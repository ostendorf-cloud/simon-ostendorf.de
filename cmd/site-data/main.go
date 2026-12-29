// SPDX-License-Identifier: Apache-2.0
package main

import (
	"log"
	"os"
	"path/filepath"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/cvdata"
)

func main() {
	if len(os.Args) != 3 {
		log.Fatal("usage: site-data source target")
	}
	if err := os.MkdirAll(os.Args[2], 0o750); err != nil { //nolint:gosec // The caller chooses the local build output directory.
		log.Fatal(err)
	}
	for _, name := range []string{"cv.de.json", "cv.en.json"} {
		data, err := os.ReadFile(filepath.Join(os.Args[1], name)) //nolint:gosec // Local build input.
		if err != nil {
			log.Fatal(err)
		}
		out, err := cvdata.Reduce(data, true)
		if err != nil {
			log.Fatal(err)
		}
		if err = os.WriteFile(filepath.Join(os.Args[2], name), out, 0o600); err != nil { //nolint:gosec // The caller chooses the local build output directory.
			log.Fatal(err)
		}
	}
}
