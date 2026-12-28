# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Pre-1.0.0 the version means: **MINOR** = new backward-compatible features,
**PATCH** = fixes and internal work. **1.0.0** marks the public launch of the
site (the map going GA). See [RELEASE.md](./RELEASE.md) for the full policy.

From the next tagged release onward this file is maintained automatically by
[release-please](https://github.com/googleapis/release-please) from
[Conventional Commits](https://www.conventionalcommits.org/) — do not hand-edit
released sections.

## [0.9.0](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.8.0...tattoo-directory-v0.9.0) (2026-12-28)


### Added

* **accounts:** account pill button + login/signup modal ([714daeb](https://github.com/jmanhart/trad-directory/commit/714daeba67ebb1446c4dd097e5737248c75b4b91))
* **accounts:** account side panel body ([3432de7](https://github.com/jmanhart/trad-directory/commit/3432de7c810da974f83f1a9e8eda980c2fe7a38a))
* **accounts:** wire up save/favorite artists ([49a8ad6](https://github.com/jmanhart/trad-directory/commit/49a8ad6c1edb8807803156af1d915770976bcd23))
* **admin:** add forms on kit fields, Combobox pickers ([570cea4](https://github.com/jmanhart/trad-directory/commit/570cea458652e4fed1fdc1a7b0230726456b1df7))
* **admin:** Add Item menu on kit Popover with an accent Button ([7ac6ac3](https://github.com/jmanhart/trad-directory/commit/7ac6ac3e336130ec28e7dcda0fafa2461e68f001))
* **admin:** analytics on kit SegmentedControl and Skeleton ([01fc144](https://github.com/jmanhart/trad-directory/commit/01fc144d3eb41df38079c76dfebb3542b95edb9c))
* **admin:** claims queue on AdminTable ([149d56e](https://github.com/jmanhart/trad-directory/commit/149d56e08139f7149652d9e0ff9f88545190b525))
* **admin:** data builder loading state uses Skeleton ([5effe15](https://github.com/jmanhart/trad-directory/commit/5effe15e8e0c0b15b1abaca58a4a1ca9c3763d7a))
* **admin:** data builder on kit Select, Button, Alert and toast ([53d05d5](https://github.com/jmanhart/trad-directory/commit/53d05d5678beab304f351dd85fb41ebec7eb6a33))
* **admin:** data tables on AdminTable with kit Tabs, SearchBar and Pagination ([e155edf](https://github.com/jmanhart/trad-directory/commit/e155edf6e59b1d68a50f03c2d4027401b16584a8))
* **admin:** detail panel docked on tokens, kit Drawer as overlay ([a6d3b73](https://github.com/jmanhart/trad-directory/commit/a6d3b73d612389dc7a451b95032fdb0e09ec72e1))
* **admin:** feature flags on kit Card, Pill and SegmentedControl ([0c43eae](https://github.com/jmanhart/trad-directory/commit/0c43eae19e4d309df3eda67d6a98eb4be9662f53))
* **admin:** Feature Flags panel to control feature audiences ([c5c0a2d](https://github.com/jmanhart/trad-directory/commit/c5c0a2d7f0d7666795befd3f925333e73d2a85d1))
* **admin:** gender filter in Data Builder ([837af5c](https://github.com/jmanhart/trad-directory/commit/837af5cbd51925f0fbcf070d6298ea5ec3237e9a))
* **admin:** install manhart-ui with a trad theme scoped to admin routes ([8b74546](https://github.com/jmanhart/trad-directory/commit/8b745462a380479e03e1f2b3d325ee30c1149d96))
* **admin:** link health on AdminTable; toast on failed check ([1757897](https://github.com/jmanhart/trad-directory/commit/17578971af793813cf67f89ea576c81c7b0079cc))
* **admin:** rebuild AdminFormComponents on manhart-ui ([1ebed32](https://github.com/jmanhart/trad-directory/commit/1ebed3252f3e2128ea655ce83ca12ce1d530e10d))
* **admin:** RecordEditor on kit buttons and fields ([d0a96d7](https://github.com/jmanhart/trad-directory/commit/d0a96d7084ea3d9082e87150bde112fa2a8d75e6))
* **admin:** show last-check detail on status pill, surface check errors ([d43a67b](https://github.com/jmanhart/trad-directory/commit/d43a67b1a6554c2f403bf5cfc88dc771db4f3afd))
* **admin:** sidebar on kit Sidebar with rail mode and Pill counts ([2e287a4](https://github.com/jmanhart/trad-directory/commit/2e287a4eb87b4985ddc8f22b601659b830501bf5))
* **admin:** StatusPill on manhart Pill, add AdminTable wrapper ([ce0c689](https://github.com/jmanhart/trad-directory/commit/ce0c68969fb61fe9fdb392188984cd9404085d33))
* **analytics:** instrument the map ([6c436f4](https://github.com/jmanhart/trad-directory/commit/6c436f413e76e0a39429daf29404199b43f06749))
* **analytics:** map events and Sentry hookups ([cd1b57e](https://github.com/jmanhart/trad-directory/commit/cd1b57e26747be6bfa598011252f3d38324a3919))
* **analytics:** report map search results so zero-result searches show ([345593e](https://github.com/jmanhart/trad-directory/commit/345593ed09efd9eecad8c4c9b907767811872013))
* **analytics:** track Instagram clicks, listing views, saves ([deabde5](https://github.com/jmanhart/trad-directory/commit/deabde592e6cc83d32fddd96f70718720a4296b2))
* **analytics:** track shop contact, artist suggestions, sign-ups ([063062f](https://github.com/jmanhart/trad-directory/commit/063062f2720ceb39aeb1f708183b70c39599793c))
* **analytics:** wire map search, listing views, saves ([b690a8e](https://github.com/jmanhart/trad-directory/commit/b690a8e2908dc81810f4f854acbe904a6023d063))
* **auth:** password sign-in/sign-up + dev mock session ([a434efc](https://github.com/jmanhart/trad-directory/commit/a434efc3c82f31bffb79d070a6e778016652a985))
* cut artist gender over to the genders lookup (app) ([b7ad2dd](https://github.com/jmanhart/trad-directory/commit/b7ad2dd3b8821e7ea8574f13e12d88200b829e7c))
* **db:** gender lookup table (expand + backfill) ([e21a4e2](https://github.com/jmanhart/trad-directory/commit/e21a4e2749b0f14a76df3d8b7f25e697dd8d0b37))
* **db:** saved_shops table so users can save shops ([74245b8](https://github.com/jmanhart/trad-directory/commit/74245b878cbd1e549f8e2a781a7367adee11e56b))
* **db:** wire on_auth_user_created profile trigger ([c893dde](https://github.com/jmanhart/trad-directory/commit/c893ddefb27b2bce878d8473e5ca323130a1e4f8))
* **flags:** runtime feature-audience layer (off/admins/everyone) ([9e52038](https://github.com/jmanhart/trad-directory/commit/9e52038f410d46751c44b5b4e6e47c74be13ef47))
* **flags:** split the Instagram claim flow onto its own flag ([2bdcdf4](https://github.com/jmanhart/trad-directory/commit/2bdcdf4d42334ff039d9d1c2aa891d5bd74f1ebb))
* **link-checker:** local authenticated batched Instagram link checker ([0dcebc8](https://github.com/jmanhart/trad-directory/commit/0dcebc81f27c399694cd6f5072955631798557f9))
* **map:** "Saved" scope in the result filter ([627949e](https://github.com/jmanhart/trad-directory/commit/627949e38dc7040e9383157a96c25aed5da7a67a))
* **map:** add Recent sidebar (recently-added timeline) ([f62219a](https://github.com/jmanhart/trad-directory/commit/f62219ab65df4735b09baef989650ee28082fc68))
* **map:** brand the map search bar with the TD logo ([283782e](https://github.com/jmanhart/trad-directory/commit/283782e1ed0538fa204a8d9995c4f9afa7237891))
* **map:** city dot shows unshopped-artist remainder at city zoom ([7db4a3f](https://github.com/jmanhart/trad-directory/commit/7db4a3f6d973cc4f34442ce51a7bf97bbbb242d8))
* **map:** clear-X while searching, count pill when the search is empty ([31d9162](https://github.com/jmanhart/trad-directory/commit/31d91622afff167471b76355b57adf86904df903))
* **map:** close the About panel from the search bar X ([3af718e](https://github.com/jmanhart/trad-directory/commit/3af718eafcf22967873c84c8844fe3387c79d2c9))
* **map:** date-added label on panel list rows ([717d630](https://github.com/jmanhart/trad-directory/commit/717d6300c901961279543646d16f543843a94133))
* **map:** detail panel shows the full location ([f272cfb](https://github.com/jmanhart/trad-directory/commit/f272cfb4efafb36580678ee80b74f80788ee68c9))
* **map:** drop shadow, thicker white ring, bolder labels on dots ([50bcb56](https://github.com/jmanhart/trad-directory/commit/50bcb5609e26133fbfadded1e4bb309ae0e12d07))
* **map:** finger-friendly tap targets for city & shop dots ([3d2ccb8](https://github.com/jmanhart/trad-directory/commit/3d2ccb85a287a1c545005dcdfba6b9c5ed08b2c7))
* **map:** gate shop-dot artist counts behind VITE_FEATURE_SHOP_ARTISTS ([1f05391](https://github.com/jmanhart/trad-directory/commit/1f05391d81f2202958f00965f03616638d531174))
* **map:** hero flows behind the search bar, no white gap ([8968035](https://github.com/jmanhart/trad-directory/commit/896803581675dbd0a730a53c355fbb905dc138e8))
* **map:** hero under drag handle + pinned Instagram CTA on mobile ([f8a43d2](https://github.com/jmanhart/trad-directory/commit/f8a43d26da63985bc722f7f53f3336306bfea0be))
* **map:** left search-results sidebar ([c11a904](https://github.com/jmanhart/trad-directory/commit/c11a904b3cd56c3d6550f5e24153068f3cbf3662))
* **map:** loading indicator, reduced-motion, aria labels, zoom init ([d2277e4](https://github.com/jmanhart/trad-directory/commit/d2277e4f94f31c24ace348fb4e97a5ec29113ece))
* **map:** make the pill a live stats count + stats sidebar ([bdc87bd](https://github.com/jmanhart/trad-directory/commit/bdc87bdf0efa34a34f566cd5bbb206867b708a49))
* **map:** morph the stats pill into an X close button when open ([c020c5b](https://github.com/jmanhart/trad-directory/commit/c020c5b7b1e473d10c6987d832841b185f04e6c6))
* **map:** mount the account pill + auth modal on the map ([71ce9e4](https://github.com/jmanhart/trad-directory/commit/71ce9e418ede50b73e765a10f9eafb328b5a452d))
* **map:** move date-added from rows to detail panels ([3f3393a](https://github.com/jmanhart/trad-directory/commit/3f3393af8b980cfb219d51f77afa0b1bda925fa8))
* **map:** move stats/recent into the left docked panel ([7bdbcab](https://github.com/jmanhart/trad-directory/commit/7bdbcab448af8c0d2e5783a7dc94d6d9d6d059af))
* **map:** move the rotating stats count into the search bar (replaces Beta) ([ac11305](https://github.com/jmanhart/trad-directory/commit/ac11305a7f239fb84baeade0da1f6082765ccc3b))
* **map:** one docked panel for all detail; drop the floating cards ([b72ee94](https://github.com/jmanhart/trad-directory/commit/b72ee94cbe10d6c0685e12b6fcc3f6ed96e6969c))
* **map:** one-tap cluster expand (fit to leaves) ([1aa5026](https://github.com/jmanhart/trad-directory/commit/1aa5026b264520870eb57f96df34878b2790a242))
* **map:** open artist/shop sheet taller so the pinned footer fits ([14e5c71](https://github.com/jmanhart/trad-directory/commit/14e5c7176e5b2fa47f4ad5b3e72045c284c6f2fb))
* **map:** open the About panel from the brand logo ([5c2e193](https://github.com/jmanhart/trad-directory/commit/5c2e1930aead308d2d43115638081bf00ea8ecbd))
* **map:** pin the stats pill to the panel edge on open; drop blue focus ring ([a5013d8](https://github.com/jmanhart/trad-directory/commit/a5013d85efbc54b135543bff02b5fac0b6368ca9))
* **map:** populate results sidebar with the selected city/region roster ([13843c8](https://github.com/jmanhart/trad-directory/commit/13843c8c532a189c575adb4dbb4f01dfc2fd7b43))
* **map:** Recently Added fills the stats panel + scrolls internally ([04b6ce1](https://github.com/jmanhart/trad-directory/commit/04b6ce166dcdd1737310eb9e8eb2ef02e1fc2c7c))
* **map:** redesign shop/artist panel details with icons ([23a4a91](https://github.com/jmanhart/trad-directory/commit/23a4a91fbbd048191fe6445b16888ebf61e2b924))
* **map:** render dots and labels at full opacity ([751968d](https://github.com/jmanhart/trad-directory/commit/751968d5ce7529c14ccd80e32d363ee6e00409da))
* **map:** result filter — All / Artists / Shops ([ea6280f](https://github.com/jmanhart/trad-directory/commit/ea6280f6581e20ceb4d1887fe398af7ac5b8f9df))
* **map:** results sidebar uses the detail card (hero header + tabs) ([190eecd](https://github.com/jmanhart/trad-directory/commit/190eecdc72c4f35b681cddbf0eaa9260bdd76c52))
* **map:** right-docked account panel that slides under the pill ([9dcbf6f](https://github.com/jmanhart/trad-directory/commit/9dcbf6f471a279b5a09957566c211c8f0d5e6646))
* **map:** rotate the stats pill through artists/shops/countries ([7dad540](https://github.com/jmanhart/trad-directory/commit/7dad540465c322728a658f45cc67865267dc83cf))
* **map:** save stars on artist + shop panels, in-panel ([6f9aabd](https://github.com/jmanhart/trad-directory/commit/6f9aabd793053a3c89c2f74414e804bbaeb36fbc))
* **map:** saved list inline in the account panel ([2d5b05a](https://github.com/jmanhart/trad-directory/commit/2d5b05ae97d573597eb4632d79e9b06beb3be523))
* **map:** search bar X is the only close for the docked sidebar ([ed4eb9f](https://github.com/jmanhart/trad-directory/commit/ed4eb9fb75d4fda6c375145a57c6d7ab7f0a2134))
* **map:** shop glyph on shop pins, scaling with zoom ([487ff95](https://github.com/jmanhart/trad-directory/commit/487ff951b3376395ebd49bbe5ab78a005a7b91ed))
* **map:** show artist count inside shop pins ([2ac786b](https://github.com/jmanhart/trad-directory/commit/2ac786bf34f00c45be3c332ef0242d7af9ef81c9))
* **map:** show zoom controls on mobile ([8482920](https://github.com/jmanhart/trad-directory/commit/84829204f8d6e051d0a700b8e04f9fe7ee35918e))
* **map:** stats pill morphs to an X; search overlays open panels ([bd37e12](https://github.com/jmanhart/trad-directory/commit/bd37e12648d1e9ff5b7096c2c899874936050de4))
* **map:** use a bar-chart icon on the stats pill ([9e15649](https://github.com/jmanhart/trad-directory/commit/9e156491b8b3d4e441b53b43c010259a1b963a99))
* **map:** wrap the account surface in a Sentry error boundary ([439f754](https://github.com/jmanhart/trad-directory/commit/439f754fe1657cbf90ce4b45684f66e1caf9bb69))
* **routing:** land on the map by default ([a552e4d](https://github.com/jmanhart/trad-directory/commit/a552e4d339f733b34ec0da1296838bf268252240))
* **search:** optional clickable brand logo (onLogoClick) ([2c54589](https://github.com/jmanhart/trad-directory/commit/2c54589b453b43765d595ddc95700bda50ed5bf3))
* **seo:** add curated llms.txt for AI agents ([9304791](https://github.com/jmanhart/trad-directory/commit/9304791ad33631617b746a4543b53e75b9e3fa0a))
* **seo:** add robots.txt + IndexNow key ([58f9886](https://github.com/jmanhart/trad-directory/commit/58f98862a18414651be417f4f16e54614e274910))
* **seo:** add SEO core (buildSeo SSOT) + client-side meta via helmet ([52ca5d9](https://github.com/jmanhart/trad-directory/commit/52ca5d99afa85d090c1acc92e0ffe3ecfaf1ecbd))
* **seo:** centralized client meta for static routes (RouteSeo) ([4a8a3ae](https://github.com/jmanhart/trad-directory/commit/4a8a3ae6615db96d1dfbee0c5cf59489b8ab3166))
* **seo:** city pages (/city/:slug) ([37e1b38](https://github.com/jmanhart/trad-directory/commit/37e1b389e9533a0220782f7beba0f528672fb14f))
* **seo:** dynamic sitemap.xml from Supabase ([8dd810d](https://github.com/jmanhart/trad-directory/commit/8dd810de20baecd2791f27693fbc93c7dc9141a0))
* **seo:** gender write shim (A) — accept legacy text, dual-write ([e789a37](https://github.com/jmanhart/trad-directory/commit/e789a37421a6bf3f584c09c815a7b376ef43f336))
* **seo:** server-render artist + shop pages from Supabase ([125b529](https://github.com/jmanhart/trad-directory/commit/125b52936c3edd3489899fe35d81030624caf73e))
* **seo:** server-render SEO routes (middleware + api/render) [v1: static] ([df4ea6a](https://github.com/jmanhart/trad-directory/commit/df4ea6ad09b67823afeee8a773fa1991efeb2e51))
* **shop:** gate shop artist roster behind VITE_FEATURE_SHOP_ARTISTS (default off) ([241879f](https://github.com/jmanhart/trad-directory/commit/241879f88b31e9925e024b6a816f4851a134eba5))


### Fixed

* **analytics:** load GA on prod domain only, one page_view per view ([e7432e4](https://github.com/jmanhart/trad-directory/commit/e7432e4fe1610917990144955bd4dc62bde64244))
* **auth:** dev login uses a real backing session so saves persist ([01e5d80](https://github.com/jmanhart/trad-directory/commit/01e5d80c395d33fa286426819964532530c802fa))
* **db:** make saved_shops migration idempotent ([96036f7](https://github.com/jmanhart/trad-directory/commit/96036f73fa4335019897805307e6e45b0f1b1aca))
* **dev:** stop /api proxy from swallowing client api/ module imports ([d15ec3f](https://github.com/jmanhart/trad-directory/commit/d15ec3f05e395719dcc8bd69f85cf311da03782f))
* **links:** probe IG via crawler-UA profile HTML, confirm dead on demand ([cc1fcf1](https://github.com/jmanhart/trad-directory/commit/cc1fcf1575f7276a0de63a95b7b38717a143e404))
* **map:** About uses the stats pill-X close; no search-state on close ([2aba19b](https://github.com/jmanhart/trad-directory/commit/2aba19bcf652b91e451602bdbff5e913bda5ab89))
* **map:** balance results-sidebar margins around the search box ([dd4c507](https://github.com/jmanhart/trad-directory/commit/dd4c50730bdaaabf68be2607ce5dab7e3cf7671a))
* **map:** blend the sheet drag-handle into the hero tint ([6dd3fbc](https://github.com/jmanhart/trad-directory/commit/6dd3fbcfde673fcbd0938208f90fa6f67353bd74))
* **map:** clean up the stats pill X on mobile ([bd3c28a](https://github.com/jmanhart/trad-directory/commit/bd3c28a24875df44ff79c824b4c068cbf9333c97))
* **map:** dock the results sidebar flush to the edge, not inset ([ad47f85](https://github.com/jmanhart/trad-directory/commit/ad47f858561dcab7acaefe099e50b69968c82242))
* **map:** fill + scroll the recent feed in the stats sidebar ([e12caff](https://github.com/jmanhart/trad-directory/commit/e12caff97a9e09bf4954e40c3e0cef39f7c10018))
* **map:** keep city/shop dots above the road layers ([c35fc77](https://github.com/jmanhart/trad-directory/commit/c35fc776ef0ef58f8018aa5af214c8992305ed5f))
* **map:** keep search bar full-width, push filter button outside the panel ([ecf334f](https://github.com/jmanhart/trad-directory/commit/ecf334fe7ad471c981282c568d5a2f5cc970fee1))
* **map:** keep the clicked city's dot anchored at full opacity ([0cd41ba](https://github.com/jmanhart/trad-directory/commit/0cd41ba67c4d40d6b98aef9cf7eecd3e4ecfa5b7))
* **map:** lock browser overscroll on the map page ([6f64fb4](https://github.com/jmanhart/trad-directory/commit/6f64fb43baaaebe80fc70559f001e8aa16bdc796))
* **map:** lock touch rotation, reset bearing/pitch on reset ([ecbe4ce](https://github.com/jmanhart/trad-directory/commit/ecbe4ce18e8d1867e57aa6b7023b7c6470a786d8))
* **map:** make the Beta tag open feedback; drop floating button ([0c66ad7](https://github.com/jmanhart/trad-directory/commit/0c66ad7b99a565f7b8e2909fe82695cca9aad7cc))
* **map:** match panel width to the search bar (border-box) ([2f237ca](https://github.com/jmanhart/trad-directory/commit/2f237cae93f54680029bd4dc4b3cad5b3593567c))
* **map:** push filter button one inset beyond the panel's right edge ([68cf737](https://github.com/jmanhart/trad-directory/commit/68cf7374a7cb036e4811f5c3845cd523e7587e48))
* **map:** register shop glyph on demand so it never renders missing ([ca95782](https://github.com/jmanhart/trad-directory/commit/ca957829bc84fcf4fd1faf9b3ff77e3cca291720))
* **map:** remove the redundant breadcrumb from the detail panel ([e747544](https://github.com/jmanhart/trad-directory/commit/e7475440df1729963d11f3e102b6994488eb677a))
* **map:** results sidebar is card-width, not a full-viewport panel ([c0846a5](https://github.com/jmanhart/trad-directory/commit/c0846a577a2a3499a85443d1367a9e10902bdada))
* **map:** space filter button one panel-inset from the search ([abd8ae3](https://github.com/jmanhart/trad-directory/commit/abd8ae322865c1f326f010c6879366b00604cdfd))
* **map:** stop mobile feedback button overlapping the search bar ([754620a](https://github.com/jmanhart/trad-directory/commit/754620adb053f5a9a090793e00987e3bcdd3bec0))
* **map:** use an X (not a back arrow) on the sub-panels ([d6973d5](https://github.com/jmanhart/trad-directory/commit/d6973d5cf00dd7fc67074ebe4c6e59a32ce9e9c2))
* **routing:** render the map at / instead of redirecting ([399f015](https://github.com/jmanhart/trad-directory/commit/399f01507e0090ef3f16181c4c52fe912be52db8))
* **saving:** optimistic star toggle for instant feedback ([52f1a87](https://github.com/jmanhart/trad-directory/commit/52f1a87183b892771186796ac05ab4aa1836563e))
* **search:** make the brand logo actually clickable ([6654500](https://github.com/jmanhart/trad-directory/commit/665450070c08673ec54c44321f70f127d11a2791))
* **search:** remove the blue focus ring on the brand logo ([0bc9e4b](https://github.com/jmanhart/trad-directory/commit/0bc9e4b756ef08d7a31fcf0e11606d4938190d38))
* **seo:** middleware uses raw protocol headers (drop @vercel/functions) ([03be299](https://github.com/jmanhart/trad-directory/commit/03be29984127684c5ae704bbe2cebafe4e2ec708))
* **seo:** run middleware on the Node.js runtime ([93d2b94](https://github.com/jmanhart/trad-directory/commit/93d2b946a0ae9db17d2f63fd968d6ad8fdf1c22e))
* **seo:** server render with CJS-safe module boundary (retry) ([f96ac5a](https://github.com/jmanhart/trad-directory/commit/f96ac5ab49a0acbfc2fa467cf95aa8b4926d50ee))
* **seo:** trim place fields (city/state/country) for clean titles/meta ([34b4500](https://github.com/jmanhart/trad-directory/commit/34b45006c390071cb58c9373df4b8c7df47e64bf))
* **telemetry:** treat *.localhost (portless dev) as self traffic ([3f154e2](https://github.com/jmanhart/trad-directory/commit/3f154e274d51b7392f0da7838b4f415bac8ed001))


### Changed

* **about:** extract reusable AboutContent ([9563d10](https://github.com/jmanhart/trad-directory/commit/9563d10328d6322eab8e743a010db33df5bdc94d))
* **admin:** drop the trad theme switch; kit tokens map to site colors at :root ([309a6e4](https://github.com/jmanhart/trad-directory/commit/309a6e456abe7720c274d08dac157d1f5145d812))
* **admin:** one shared SegmentedControl look across admin ([ae68528](https://github.com/jmanhart/trad-directory/commit/ae685280499b6d1a5ae62fe98f757e168d404ec4))
* **flags:** gate accounts on the runtime feature flag ([18e15aa](https://github.com/jmanhart/trad-directory/commit/18e15aae426d0c4a6b5304598671636a06b37f8d))
* **map:** drop full-canvas drop-shadow on mobile ([d870663](https://github.com/jmanhart/trad-directory/commit/d8706635f2b28ef38ea710454f20a1143331ec53))
* **map:** fix choppy sidebar scroll + stop the 3s whole-map re-render ([0843102](https://github.com/jmanhart/trad-directory/commit/0843102a1c54c6bf158793e7f7700bd8964c3209))
* **map:** throttle zoom-driven re-renders to threshold crossings ([581e95a](https://github.com/jmanhart/trad-directory/commit/581e95ac7fdf21ea0aad5ae644ad2eff9416a9d0))
* **map:** use 110m world borders instead of 50m ([de08f7f](https://github.com/jmanhart/trad-directory/commit/de08f7fef356598fed81cb4eb2d461e4d59fdae5))
* **saving:** generalize to artists + shops, star icon ([25ea582](https://github.com/jmanhart/trad-directory/commit/25ea582188a0c36ef7dae35bf734819be9c41d09))


### Reverted

* **map:** hide zoom controls on mobile again ([e20c06d](https://github.com/jmanhart/trad-directory/commit/e20c06df35c3e89efd6cc796b572b319c1160de6))

## [0.8.0](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.7.0...tattoo-directory-v0.8.0) (2026-09-12)


### Added

* **map:** shop dots show artist count, city dot shows unshopped artists ([#83](https://github.com/jmanhart/trad-directory/issues/83)) ([ed85a59](https://github.com/jmanhart/trad-directory/commit/ed85a597d9b0c9e1d5476c9e0f95c997e6cecec8))


### Fixed

* **scripts:** backup loads prod creds from .env.local ([e5591a1](https://github.com/jmanhart/trad-directory/commit/e5591a1f61882ef6789b2f9fa6efe542842d867f))

## [0.7.0](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.6.0...tattoo-directory-v0.7.0) (2026-09-11)


### Added

* **map:** shop location pins across the US, with an admin geocoded flag ([#81](https://github.com/jmanhart/trad-directory/issues/81)) ([f82321f](https://github.com/jmanhart/trad-directory/commit/f82321f7465f56a00546b84aa793d97020b1db6b))
* **map:** warm street basemap with labels that fade in on zoom ([#79](https://github.com/jmanhart/trad-directory/issues/79)) ([a93d1fb](https://github.com/jmanhart/trad-directory/commit/a93d1fbaec5b7e01664294bd8d43df25393a635f))
* **map:** high-fidelity boundaries via self-hosted PMTiles vector tiles ([#78](https://github.com/jmanhart/trad-directory/issues/78)) ([45f95f7](https://github.com/jmanhart/trad-directory/commit/45f95f78c92e85aeb2e9594450cfc54b09dd3a32))
* **map:** softer choropleth palette + restyled count markers ([#77](https://github.com/jmanhart/trad-directory/issues/77)) ([6576aa3](https://github.com/jmanhart/trad-directory/commit/6576aa3e0719b84f7ed22265df37d01a978e7c6e))
* keep own/local traffic out of Sentry replays + Vercel Analytics ([35f440b](https://github.com/jmanhart/trad-directory/commit/35f440b7d45d818e4c54a4fbd77c278a0f4464a4))

## [0.6.0](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.5.0...tattoo-directory-v0.6.0) (2026-09-07)


### Added

* **db:** replace styles catalog with curated tattoo-style set ([#74](https://github.com/jmanhart/trad-directory/issues/74)) ([b8c642e](https://github.com/jmanhart/trad-directory/commit/b8c642e8e4a5daf276171a1393aec4dc1be9eed3))

## [0.5.0](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.4.3...tattoo-directory-v0.5.0) (2026-09-07)


### Added

* **db:** artist styles bones (styles, categories, artist_styles) ([#70](https://github.com/jmanhart/trad-directory/issues/70)) ([e37ad81](https://github.com/jmanhart/trad-directory/commit/e37ad819126516bf0a04bc8d159afd7cf8d0ea03))
* **db:** contract — drop artist_shop + artists.city_id/secondary_city_id ([#72](https://github.com/jmanhart/trad-directory/issues/72)) ([10812fb](https://github.com/jmanhart/trad-directory/commit/10812fbf7985708b3092867069742fcf93437682))

## [0.4.3](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.4.2...tattoo-directory-v0.4.3) (2026-09-07)


### Fixed

* **map:** allow zooming into the 3D globe ([#60](https://github.com/jmanhart/trad-directory/issues/60)) ([93f6241](https://github.com/jmanhart/trad-directory/commit/93f6241c38c74cd1a4e3b30d2ce095af48490ed4))
* **map:** search bar spans card width, beta tag overlaid on top ([43fd360](https://github.com/jmanhart/trad-directory/commit/43fd36037d4918a1fd97338a57dc7278c6e5aad4))

## [0.4.2](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.4.1...tattoo-directory-v0.4.2) (2026-09-06)


### Fixed

* **search:** left-align suggestion name next to the icon ([0b62a83](https://github.com/jmanhart/trad-directory/commit/0b62a837886efa97a9c547a524aecdf6964ea982))
* **search:** match clear (x) icon size to the magnifier with symmetric margin ([b940f8f](https://github.com/jmanhart/trad-directory/commit/b940f8f225d61c9ae8100de3f114231ded05ada4))

## [0.4.1](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.4.0...tattoo-directory-v0.4.1) (2026-09-06)


### Fixed

* **search:** left-align suggestion name next to the icon ([0b62a83](https://github.com/jmanhart/trad-directory/commit/0b62a837886efa97a9c547a524aecdf6964ea982))
* **search:** match clear (x) icon size to the magnifier with symmetric margin ([b940f8f](https://github.com/jmanhart/trad-directory/commit/b940f8f225d61c9ae8100de3f114231ded05ada4))

## [0.4.1](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.4.0...tattoo-directory-v0.4.1) (2026-09-05)


### Added

* **search:** SuggestionItem + SuggestionMenu primitives (accessible listbox, keyboard nav) ([#54](https://github.com/jmanhart/trad-directory/issues/54))
* **common:** Tag and Tooltip components (accessible, app-styled) ([#54](https://github.com/jmanhart/trad-directory/issues/54))
* **storybook:** living Search/Overview docs + autodocs across components ([#54](https://github.com/jmanhart/trad-directory/issues/54))


### Changed

* **search:** unify on SearchBar → SuggestionMenu → SuggestionItem; add a controlled filter mode ([#54](https://github.com/jmanhart/trad-directory/issues/54))
* **admin:** replace TableSearch with SearchBar filter mode on the data tables ([#54](https://github.com/jmanhart/trad-directory/issues/54))
* **map:** search-first overlay (remove hamburger/sidebar); standard SearchBar with a BETA tag + tooltip ([#54](https://github.com/jmanhart/trad-directory/issues/54))
* **admin:** polish the data table — thinner header divider, clean corners, bolder active tab, unified spacing ([#51](https://github.com/jmanhart/trad-directory/issues/51))
* **admin:** add headroom above the top value in the analytics chart; remove the Data Health section ([#52](https://github.com/jmanhart/trad-directory/issues/52))


### Fixed

* **admin:** data-builder pulled artists from every same-named city — match by city_id (e.g. Portland ME vs OR) ([#50](https://github.com/jmanhart/trad-directory/issues/50))

## [0.4.0](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.3.1...tattoo-directory-v0.4.0) (2026-08-29)


### Added

* **api:** accept secondary_city_id and country_id on update ([17b5af1](https://github.com/jmanhart/trad-directory/commit/17b5af1209f9df3a64f15c96bce9ceba8eba9cf1))


### Changed

* **admin:** extract shared RecordEditor; scope Link Health edit in-place ([#48](https://github.com/jmanhart/trad-directory/issues/48)) ([a262436](https://github.com/jmanhart/trad-directory/commit/a2624368355e88ea0f15e2bf62380a9affd28841))

## [0.3.1](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.3.0...tattoo-directory-v0.3.1) (2026-08-29)


### Fixed

* **api:** replace Promise.withResolvers with plain Promise for Node 20 ([#44](https://github.com/jmanhart/trad-directory/issues/44)) ([fb9aa5d](https://github.com/jmanhart/trad-directory/commit/fb9aa5df8242d7d1b910c328f11d6d6fda484a9c))

## [0.3.0](https://github.com/jmanhart/trad-directory/compare/tattoo-directory-v0.2.0...tattoo-directory-v0.3.0) (2026-08-29)


### Added

* add complete release management system with Sentry integration ([a29aeed](https://github.com/jmanhart/trad-directory/commit/a29aeed159a9faf9872eff2d5b0db51916a04129))
* add comprehensive Sentry integration 🎉 Victory ([f27ab47](https://github.com/jmanhart/trad-directory/commit/f27ab47139f9ea477fa36a2724af41fa3dd898c6))
* add comprehensive Sentry integration 🎉 Victory ([f90770c](https://github.com/jmanhart/trad-directory/commit/f90770c4e819ca7eabf167b0deb3ee4714598b0c))
* Add Valkey caching to MCP API endpoints ([6691fb6](https://github.com/jmanhart/trad-directory/commit/6691fb6b2035fb6aad92ee2897478f455b958899))
* **admin:** add AdminDetailPanel flyout shell ([a964597](https://github.com/jmanhart/trad-directory/commit/a96459788df62f585f404d8dcbd6fab3b539dc3d))
* **admin:** entries-over-time chart on analytics tab ([41854cc](https://github.com/jmanhart/trad-directory/commit/41854cc29c046ec65892bb4dcfab1ffd0b5191fc))
* **admin:** entries-over-time chart on the analytics tab ([425b7ba](https://github.com/jmanhart/trad-directory/commit/425b7ba54265458868886b87dbe9872c5bce6fb6))
* **admin:** replace edit modal with push flyout panel ([7ec4a02](https://github.com/jmanhart/trad-directory/commit/7ec4a02076a15d37f5c1ed9cb3e37d42ff3fee4d))
* **api:** add entryTimeline endpoint ([d1d0573](https://github.com/jmanhart/trad-directory/commit/d1d057346c98ab6c17f77607df75cf874bd599e4))
* **map:** country drill-down + scoped search preview ([13a029c](https://github.com/jmanhart/trad-directory/commit/13a029cc45a017f2378db4a78f00e88bdf432627))
* **map:** country-wide panel with state drill-down + breadcrumbs ([e447c67](https://github.com/jmanhart/trad-directory/commit/e447c6710e79356e3df1f0b5e88be88fdc978f64))
* **map:** explode North America into country dots + click-to-panel ([dd05593](https://github.com/jmanhart/trad-directory/commit/dd0559344c80a300c291e1f853f8d75711236dee))
* **map:** shared map primitives + scoped search-results preview ([54bacf3](https://github.com/jmanhart/trad-directory/commit/54bacf364dfb7bea7628e5003ace57963bd6a682))
* **sentry:** forward console logs to Sentry (prod only) ([e6d99cf](https://github.com/jmanhart/trad-directory/commit/e6d99cf50057faee1bba25ccfd11da7a7d443d7e))
* **sentry:** forward console logs to Sentry (prod only) ([c120a76](https://github.com/jmanhart/trad-directory/commit/c120a765fe580d1d32ff932492caa066650a63ba))
* **storybook:** add component gallery (SB 8.6.18, react-vite) ([60e6418](https://github.com/jmanhart/trad-directory/commit/60e6418c9f7176c69b1d774fe95e0a70b60c4bd5))
* **storybook:** component gallery + fix the failing storybook deploy ([e1f7acd](https://github.com/jmanhart/trad-directory/commit/e1f7acdfebe75e518950179c1f9ab4015ee1ee7e))


### Fixed

* **admin:** address Seer review on the data view ([b25e8d2](https://github.com/jmanhart/trad-directory/commit/b25e8d2e3c569f8ff837d3ce86a11ee87ffce351))
* **admin:** open flyout instantly, load data after ([5c80057](https://github.com/jmanhart/trad-directory/commit/5c800579b6566982e0acb22ee3d26d67ef68b7ab))
* **admin:** refresh entries chart on tab focus ([d43560e](https://github.com/jmanhart/trad-directory/commit/d43560ebe4b554bbf18648a08a91025a752aff16))
* **map:** address Seer review - Other row + region subtitle ([c0f5823](https://github.com/jmanhart/trad-directory/commit/c0f582358981c35edf1772a7e22fd415c58517f6))
* **map:** address Seer review on mobile sheet ([ccbc060](https://github.com/jmanhart/trad-directory/commit/ccbc0609e47b27526efd42dc5988b31038094aec))
* **map:** attach bottom-sheet drag listeners when sheet opens ([b73fc84](https://github.com/jmanhart/trad-directory/commit/b73fc8429425e02f063582f941f66a936a3da921))
* **map:** disable rotate/pitch gestures ([0835f72](https://github.com/jmanhart/trad-directory/commit/0835f7213af2f167d993ed3ebeb86d45170d7b9c))
* **map:** hide zoom controls on mobile ([f271f76](https://github.com/jmanhart/trad-directory/commit/f271f767f67bfe98a0a8866d52191febe3ecbacc))
* **map:** mobile map viewer quick wins ([cdc34da](https://github.com/jmanhart/trad-directory/commit/cdc34da6befa4a4de8ffb48a0d0e7abbf1602242))
* **map:** move mobile zoom controls above bottom sheet ([e9cdd8d](https://github.com/jmanhart/trad-directory/commit/e9cdd8d66ffeda8d3b2eb22aeef3333d396a0e6e))
* **map:** pin panel header + tabs while list scrolls on mobile ([2055360](https://github.com/jmanhart/trad-directory/commit/205536066e71c076f0bf7d0d803996c82fd7fc78))
* **map:** reserve bottom-sheet space in mobile map padding ([bdbd7ea](https://github.com/jmanhart/trad-directory/commit/bdbd7eac31bda7a79c64a0793377cfec6cf9c85c))
* **map:** size mobile bottom sheet with dvh not vh ([07986f4](https://github.com/jmanhart/trad-directory/commit/07986f453f72181f41d056e7ae52e5a65ebbd22f))
* Restore missing MCP API files and update production URL ([64d728c](https://github.com/jmanhart/trad-directory/commit/64d728c307596d1dac55b1cd907ac595c035a87f))
* Update MCP API URL to use correct production domain ([75db1c8](https://github.com/jmanhart/trad-directory/commit/75db1c864e6b6ab98109041fd2fd167f5e7e5c21))
* Update production URL to latest deployment ([303dbb7](https://github.com/jmanhart/trad-directory/commit/303dbb770ee23de7fb302b0a645cab6b244b371c))
* **vercel:** remove invalid functions pattern; no serverless functions; keep Vite build ([43ef689](https://github.com/jmanhart/trad-directory/commit/43ef689a71e9a27c1f92d21b7ee0dcac2a6202a0))


### Changed

* **admin:** consolidate entity pages into one Data view ([3c0729b](https://github.com/jmanhart/trad-directory/commit/3c0729b92eb1cb1eb90e89365251e548e653ec41))
* **admin:** consolidate entity pages into one Data view ([ed2160c](https://github.com/jmanhart/trad-directory/commit/ed2160c15944114c09d4af4d7dacd0ea6b8fa382))
* **admin:** drop stats cards from Data, fix submissions table ([346d5c4](https://github.com/jmanhart/trad-directory/commit/346d5c4a3bdd3e9f880f6da2ffcd5c021d3c62c9))
* **admin:** full-height sidebar, drop top bar on desktop ([4246b04](https://github.com/jmanhart/trad-directory/commit/4246b04658f8e0c5f108d2183f6c696e93825202))

## [Unreleased]

### Added

- **Backend observability for the link-health workflow** — a shared
  `api/_utils/sentry.ts` init turns on tracing, structured logs, and metrics
  for the serverless functions (previously `dsn`-only, so all three were
  no-ops). The Instagram probe emits a span per request (latency + result) plus
  `ig.probe` / `ig.probe.latency_ms` / `ig.throttle` metrics; the cron wraps
  each wave in a root span and logs every status transition + a wave summary
  (`link.transition`, `link_health.wave`, `link_health.due_remaining`); the
  on-demand Check Link is spanned, logged, and flushed.
- **Semantic-versioned Sentry releases** (`[email protected]`) across the
  frontend and backend, replacing the per-commit SHA release names.
- **Automated releases** — a `release-please` GitHub Action maintains a Release
  PR that bumps the version + updates this changelog from Conventional Commits
  (`fix`/`perf`/`refactor` → patch, `feat` → minor; `1.0.0` held for the map
  launch). Documented in a rewritten `RELEASE.md`.

## [0.2.0]

### Added

- **Link Health ("link-pulse")** — a reliable unauthenticated Instagram
  existence probe, a confidence-based state machine
  (`unchecked` / `alive` / `suspect` / `dead` / `unknown`, dead only after 3
  consecutive dead probes), and a priority-wave cron checker with rate-limit
  backoff.
- **Admin Link Health view** — filterable by status, per-row **Check Link**
  (live probe), Ignore / Recheck actions, and an Edit deep-link into the data
  browser.
- **Data-browser link health** — a clickable status pill (one-click live
  check) and link-health fields (status, last alive, last checked) in the
  detail flyout.
- **Compact table locations** — city in full with US / Canadian / Australian
  state and country abbreviations (e.g. `Seattle, WA, US`), truncating with an
  ellipsis when still too long; full names preserved in the detail flyout.

### Changed

- Shops data table drops the **Address** column so the Shop Name fits on one
  line; address remains in the detail flyout and is still searchable.

_History before 0.2.0 predates this changelog._

[Unreleased]: https://github.com/jmanhart/trad-directory/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/jmanhart/trad-directory/releases/tag/v0.2.0
