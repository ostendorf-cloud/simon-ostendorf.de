// SPDX-License-Identifier: Apache-2.0

// Package config reads the API environment.
package config

import (
	"fmt"
	"log/slog"
	"os"
	"time"

	cv "github.com/ostendorf-cloud/cv"
)

const prefix = "SIMON_OSTENDORF_API_"

// Config holds the validated service settings.
type Config struct {
	Listen, Metrics string
	Level           slog.Level
	Reader          cv.Config
}

// Address returns the service address, also used by healthcheck.
func Address() string {
	if a := os.Getenv(prefix + "LISTEN_ADDR"); a != "" {
		return a
	}
	return ":8080"
}

// Load reads settings without logging credential values.
func Load() (Config, error) {
	get := func(key string) string { return os.Getenv(prefix + key) }
	levels := get("SHOW_SKILL_LEVELS") != ""
	c := Config{Listen: Address(), Metrics: get("METRICS_ADDR"), Reader: cv.Config{BaseURL: get("CVD_URL"), TokenFile: get("CVD_TOKEN_FILE"), RefreshInterval: 10 * time.Minute, PDF: true, Contact: true, SkillLevels: &levels}}
	if _, ok := os.LookupEnv(prefix + "CVD_TOKEN"); ok || c.Reader.BaseURL == "" || c.Reader.TokenFile == "" {
		return c, fmt.Errorf("set CVD_URL and CVD_TOKEN_FILE only for credentials")
	}
	if v := get("LOG_LEVEL"); v != "" && c.Level.UnmarshalText([]byte(v)) != nil {
		return c, fmt.Errorf("invalid LOG_LEVEL")
	}
	if v := get("CVD_REFRESH_INTERVAL"); v != "" {
		d, err := time.ParseDuration(v)
		if err != nil || d < time.Minute || d > 24*time.Hour {
			return c, fmt.Errorf("CVD_REFRESH_INTERVAL must be between 1m and 24h")
		}
		c.Reader.RefreshInterval = d
	}
	return c, nil
}
