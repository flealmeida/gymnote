# Stable decorative background during mobile toolbar changes

The supplied Android Brave recording shows the image moving as the browser's top and bottom controls collapse/expand during scrolling. The image layer used fixed positioning with both top and bottom insets and an automatic height, so a change in its containing viewport could resize the cover image and recalculate its centred crop. The gradient overlay also filled that changing viewport.

Both decorative pseudo-elements now have explicit large-viewport heights (100lvh, plus the image's existing 18px blur overscan on each side). A preceding vh declaration provides a fallback. Their top positions remain fixed; toolbar changes can reveal more of the same background instead of resizing it. Body and modal sizing continue to use dynamic viewport units where fitting the visible screen matters. No scroll listeners or resize handlers were added.

Reference: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#large_viewport_units describes large viewport lengths as stable while browser interfaces expand/retract.

Validation: TypeScript/Vite production build passed. Local browser scroll from 0 to 379px kept the image at top -18px / height 929px and the overlay at top 0 / height 893px, with no horizontal overflow. The desktop preview cannot reproduce native mobile toolbar animation; confirmation in the original Brave browser is still needed after deployment.
