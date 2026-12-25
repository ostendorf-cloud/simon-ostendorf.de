<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <div class="min-h-dvh">
    <SkipLink class="print:hidden" />
    <SiteHeader class="print:hidden" />
    <main id="main" tabindex="-1" class="outline-none">
      <slot />
    </main>
    <SiteFooter class="print:hidden" />
  </div>
</template>
