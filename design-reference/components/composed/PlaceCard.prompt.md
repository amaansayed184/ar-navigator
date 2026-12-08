The core recommendation card. Information priority: name > category+distance > rating > price > badges — never show all at once on `list` layout.

```jsx
<PlaceCard layout="list" name="Bandra Fort" category="Landmark" distance="1.2km" rating={4.4} ratingCount={892} priceLevel={0} gem verified />
<PlaceCard layout="featured" name="Sanjay Gandhi NP" category="Nature" distance="8km" rating={4.6} gem />
```

`list` (default, horizontal) for feed/search results; `featured` (tall, image-bleed) for "For You" carousels. Real app uses `expo-image` with blurhash; this kit shows an image placeholder.
