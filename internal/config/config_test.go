// SPDX-License-Identifier: Apache-2.0
package config_test

import (
	"testing"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/config"
)

func TestLoad(t *testing.T) {
	for _, key := range []string{"CVD_URL", "CVD_TOKEN_FILE", "CVD_TOKEN", "CVD_REFRESH_INTERVAL", "LOG_LEVEL", "SHOW_SKILL_LEVELS"} {
		t.Run(key, func(t *testing.T) {
			const prefix = "SIMON_OSTENDORF_API_"
			t.Setenv(prefix+"CVD_URL", "https://example.test")
			t.Setenv(prefix+"CVD_TOKEN_FILE", "/fixture")
			value := "invalid"
			if key == "CVD_URL" || key == "CVD_TOKEN_FILE" {
				value = ""
			}
			t.Setenv(prefix+key, value)
			cfg, err := config.Load()
			if key == "SHOW_SKILL_LEVELS" {
				if err != nil || !*cfg.Reader.SkillLevels {
					t.Fatal("expected levels")
				}
			} else if err == nil {
				t.Fatal("accepted invalid config")
			}
		})
	}
}
