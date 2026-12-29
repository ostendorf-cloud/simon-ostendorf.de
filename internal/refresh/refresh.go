// SPDX-License-Identifier: Apache-2.0

// Package refresh decides when the service asks its upstream again.
package refresh

import (
	"context"
	"time"
)

const (
	firstPause = time.Second
	maxPause   = time.Minute
)

// Run calls refresh at once and then at every interval, until ctx ends. After a failure it retries
// after one second. The pause doubles with each further failure, up to a minute or the interval,
// whichever is shorter.
func Run(ctx context.Context, interval time.Duration, refresh func(context.Context) bool) {
	pause := firstPause
	for ctx.Err() == nil {
		delay := interval
		if refresh(ctx) {
			pause = firstPause
		} else {
			delay = min(pause, interval)
			pause = min(2*pause, maxPause)
		}
		select {
		case <-ctx.Done():
		case <-time.After(delay):
		}
	}
}
