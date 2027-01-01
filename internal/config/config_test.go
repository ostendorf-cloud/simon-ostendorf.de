// SPDX-License-Identifier: Apache-2.0
package config_test

import (
	"strings"
	"testing"
	"time"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/config"
)

const prefix = "SIMON_OSTENDORF_API_"

func setRequired(t *testing.T) {
	t.Helper()
	t.Setenv(prefix+"CVD_URL", "https://example.test")
	t.Setenv(prefix+"CVD_TOKEN_FILE", "/fixture")
}

func TestLoadRefuses(t *testing.T) {
	const interval = "CVD_REFRESH_INTERVAL must be a duration from 1m to 24h"
	for _, tc := range []struct{ name, key, value, want string }{
		{"no address", "CVD_URL", "", "CVD_URL is missing"},
		{"no token file", "CVD_TOKEN_FILE", "", "CVD_TOKEN_FILE is missing"},
		{"plain token", "CVD_TOKEN", "plain-value", "CVD_TOKEN must not be set"},
		{"unknown level", "LOG_LEVEL", "loud", "LOG_LEVEL must be"},
		{"origin with a path", "PAGE_ORIGIN", "https://example.test/", "PAGE_ORIGIN must be"},
		{"origin in upper case", "PAGE_ORIGIN", "https://Example.test", "PAGE_ORIGIN must be"},
		{"origin with the default port", "PAGE_ORIGIN", "https://example.test:443", "PAGE_ORIGIN must be"},
		{"origin without a scheme", "PAGE_ORIGIN", "example.test", "PAGE_ORIGIN must be"},
		{"every origin", "PAGE_ORIGIN", "*", "PAGE_ORIGIN must be"},
		{"no duration", "CVD_REFRESH_INTERVAL", "often", interval},
		{"interval too short", "CVD_REFRESH_INTERVAL", "59s", interval},
		{"interval too long", "CVD_REFRESH_INTERVAL", "24h0m1s", interval},
	} {
		t.Run(tc.name, func(t *testing.T) {
			setRequired(t)
			t.Setenv(prefix+tc.key, tc.value)
			_, err := config.Load()
			if err == nil || !strings.HasPrefix(err.Error(), prefix+tc.want) {
				t.Fatalf("error = %v, want %s%s", err, prefix, tc.want)
			}
			if strings.Contains(err.Error(), "plain-value") {
				t.Fatal("the error holds the token")
			}
		})
	}
}

func TestLoad(t *testing.T) {
	for value, want := range map[string]time.Duration{"": 10 * time.Minute, "1m": time.Minute, "24h": 24 * time.Hour} {
		t.Run("interval "+value, func(t *testing.T) {
			setRequired(t)
			t.Setenv(prefix+"CVD_REFRESH_INTERVAL", value)
			cfg, err := config.Load()
			if err != nil || cfg.Reader.RefreshInterval != want {
				t.Fatalf("interval = %v, error = %v", cfg.Reader.RefreshInterval, err)
			}
		})
	}
	for value, want := range map[string]bool{"": false, "true": true, "false": true} {
		t.Run("levels "+value, func(t *testing.T) {
			setRequired(t)
			t.Setenv(prefix+"SHOW_SKILL_LEVELS", value)
			cfg, err := config.Load()
			if err != nil || *cfg.Reader.SkillLevels != want {
				t.Fatalf("levels = %v, error = %v", *cfg.Reader.SkillLevels, err)
			}
		})
	}
	for _, value := range []string{"", "https://example.test", "http://localhost:3300"} {
		t.Run("page origin "+value, func(t *testing.T) {
			setRequired(t)
			t.Setenv(prefix+"PAGE_ORIGIN", value)
			cfg, err := config.Load()
			if err != nil || cfg.PageOrigin != value {
				t.Fatalf("page origin = %q, error = %v", cfg.PageOrigin, err)
			}
		})
	}
}
