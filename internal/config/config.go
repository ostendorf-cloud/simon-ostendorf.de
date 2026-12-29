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
	if _, ok := os.LookupEnv(prefix + "CVD_TOKEN"); ok {
		return c, fmt.Errorf("%sCVD_TOKEN must not be set: write the token to a file and name it in %sCVD_TOKEN_FILE", prefix, prefix)
	}
	if c.Reader.BaseURL == "" {
		return c, fmt.Errorf("%sCVD_URL is missing: set it to the address of cvd", prefix)
	}
	if c.Reader.TokenFile == "" {
		return c, fmt.Errorf("%sCVD_TOKEN_FILE is missing: set it to the path of the token file", prefix)
	}
	if v := get("LOG_LEVEL"); v != "" && c.Level.UnmarshalText([]byte(v)) != nil {
		return c, fmt.Errorf("%sLOG_LEVEL must be debug, info, warn or error", prefix)
	}
	if v := get("CVD_REFRESH_INTERVAL"); v != "" {
		d, err := time.ParseDuration(v)
		if err != nil || d < time.Minute || d > 24*time.Hour {
			return c, fmt.Errorf("%sCVD_REFRESH_INTERVAL must be a duration from 1m to 24h", prefix)
		}
		c.Reader.RefreshInterval = d
	}
	return c, nil
}
