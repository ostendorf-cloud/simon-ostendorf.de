// SPDX-License-Identifier: LicenseRef-Proprietary

// The sites whose processing the central privacy policy describes, in the order of the page.
// A new site is one file app/components/privacy/sites/<id>.vue and one line here.
export interface PrivacySite {
  /** The anchor of the section: #site-<id>. It is the file name without the extension. */
  id: string
  /** The name of the site as it is written on the page. */
  name: string
}

export const privacySites: readonly PrivacySite[] = [
  { id: 'ostendorf-dev', name: 'ostendorf.dev' },
  { id: 'ostendorf-tech', name: 'ostendorf.tech' },
  { id: 'me-ostendorf-link', name: 'me.ostendorf.link' },
  { id: 'burnlink', name: 'burnlink' },
  { id: 'qarr', name: 'qarr' },
  { id: 'wishlist', name: 'wishlist' },
]
