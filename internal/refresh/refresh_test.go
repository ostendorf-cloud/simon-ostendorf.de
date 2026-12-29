// SPDX-License-Identifier: Apache-2.0
package refresh_test

import (
	"context"
	"slices"
	"testing"
	"testing/synctest"
	"time"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/refresh"
)

func TestRun(t *testing.T) {
	t.Parallel()
	tests := []struct {
		name     string
		interval time.Duration
		results  []bool
		// The seconds after the start at which each call happens.
		want []int
	}{
		{"waits for the interval after a success", 10 * time.Minute, []bool{true, true, true}, []int{0, 600, 1200}},
		{"recovers before the first interval ends", 24 * time.Hour, []bool{false, false, true}, []int{0, 1, 3}},
		{"caps the pause at a minute", 24 * time.Hour, make([]bool, 9), []int{0, 1, 3, 7, 15, 31, 63, 123, 183}},
		{"caps the pause at the interval", 5 * time.Second, make([]bool, 6), []int{0, 1, 3, 7, 12, 17}},
		{"starts again with a short pause after a success", time.Minute, []bool{false, false, true, false, true}, []int{0, 1, 3, 63, 64}},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			synctest.Test(t, func(t *testing.T) {
				ctx, cancel := context.WithCancel(t.Context())
				defer cancel()
				start := time.Now()
				var got []int
				refresh.Run(ctx, tc.interval, func(context.Context) bool {
					got = append(got, int(time.Since(start).Seconds()))
					if len(got) == len(tc.results) {
						cancel()
					}
					return tc.results[len(got)-1]
				})
				if !slices.Equal(got, tc.want) {
					t.Errorf("calls at %v, want %v", got, tc.want)
				}
			})
		})
	}
}
