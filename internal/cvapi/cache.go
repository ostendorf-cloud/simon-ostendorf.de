package cvapi

import (
	"context"
	"sync"
	"time"

	"github.com/ostendorf-cloud/cv/client"
	"github.com/ostendorf-cloud/govue/logging"
)

// cache holds the last good document of one language. One mutex guards it
// and stays held while cvd is read, so a burst of requests after the expiry
// makes one read, not one each.
type cache struct {
	src Source

	mu      sync.Mutex
	doc     *client.Document
	etag    string
	checked time.Time // the last time doc was confirmed current
	failed  time.Time // the last failed read, zero after a good one
	lastErr error     // the error of that read
}

// document returns the cached document while it is fresh, otherwise it asks
// cvd again with the stored ETag. When cvd fails it returns the last good
// copy, or the error when nothing was ever loaded. A failed read is not
// repeated before the backoff has passed.
func (s *Service) document(ctx context.Context, lang string) (*client.Document, error) {
	c := s.sources[lang]
	c.mu.Lock()
	defer c.mu.Unlock()

	now := s.now()
	if c.doc != nil && now.Sub(c.checked) < s.ttl {
		return c.doc, nil
	}
	if !c.failed.IsZero() && now.Sub(c.failed) < s.backoff {
		return c.fallback()
	}

	// The read must not die with the first caller's request: others wait on
	// its result.
	readCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), s.timeout)
	defer cancel()
	res, err := c.src.Get(readCtx, c.etag)
	switch {
	case err != nil:
		c.failed, c.lastErr = now, err
		if c.doc != nil {
			logging.FromContext(ctx).WarnContext(ctx, "serving a stale CV, cvd read failed",
				"lang", lang, "error", err.Error(), "age", now.Sub(c.checked).Round(time.Second).String())
		}
		return c.fallback()
	case res.NotModified && c.doc != nil:
		c.checked = now
	case res.Document != nil:
		c.doc, c.etag, c.checked = res.Document, res.ETag, now
	default:
		// A 304 without a held document cannot happen: no ETag was sent.
		c.failed, c.lastErr = now, client.ErrDecode
		return c.fallback()
	}
	c.failed, c.lastErr = time.Time{}, nil
	return c.doc, nil
}

// fallback is the last good copy, or the last error when there is none. The
// caller holds the mutex.
func (c *cache) fallback() (*client.Document, error) {
	if c.doc != nil {
		return c.doc, nil
	}
	return nil, c.lastErr
}
