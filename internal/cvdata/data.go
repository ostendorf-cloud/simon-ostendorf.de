// SPDX-License-Identifier: Apache-2.0

// Package cvdata projects a CV onto the public schema shared by the build and service.
package cvdata

import (
	"encoding/json"
	"fmt"
	"slices"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/api/gen"
)

// Reduce decodes only fields named by the site's OpenAPI types, including nested fields.
func Reduce(data []byte, levels bool) ([]byte, error) {
	var doc gen.Cv
	if err := json.Unmarshal(data, &doc); err != nil {
		return nil, fmt.Errorf("read CV: %w", err)
	}
	if doc.SchemaVersion != 1 || len(doc.Experience) == 0 {
		return nil, fmt.Errorf("unsupported or empty CV")
	}
	if !levels {
		for i := range doc.Skills {
			doc.Skills[i].Level = nil
		}
	}
	for _, p := range doc.Projects {
		if p.Links != nil {
			links := *p.Links
			keep := links[:0]
			for _, link := range links {
				if slices.Contains([]string{"repository", "docs", "website"}, string(link.Type)) {
					keep = append(keep, link)
				}
			}
			*p.Links = keep
		}
	}
	return json.Marshal(doc)
}
