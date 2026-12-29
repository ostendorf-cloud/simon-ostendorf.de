// SPDX-License-Identifier: Apache-2.0
package cvdata_test

import (
	"strings"
	"testing"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/cvdata"
)

func TestReduce(t *testing.T) {
	t.Parallel()
	for _, levels := range []bool{false, true} {
		b, err := cvdata.Reduce([]byte(`{"schema_version":1,"experience":[{"unknown":"private"}],"contact":{"email":"private","address":"private"},"references":["private"],"skills":[{"level":"expert","evidence":"private"}],"languages":[{"level":"working"}],"projects":[{"audience":"private","links":[{"type":"demo","url":"private"},{"type":"docs","unknown":"private"}]}]}`), levels)
		s := string(b)
		if err != nil || strings.Contains(s, "private") || strings.Contains(s, "expert") != levels || !strings.Contains(s, "working") || !strings.Contains(s, "docs") {
			t.Fatal(s, err)
		}
	}
}
