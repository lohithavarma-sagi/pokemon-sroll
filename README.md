# Pokemon scroll

A trainer walks the map and collects scrolls. This slice is the character customization screen. The map dashboard can link to it.

## Run it

```bash
npm install
npm run dev
```

Open `/` and press **Character Customization**, or go straight to `/customize`.

## How the other page opens it

Point the dashboard button at `/customize`, or render `AvatarCustomizer` from `components/avatar-customizer.tsx`.

Save writes the trainer to `localStorage` under `pokemon-scroll.avatar`. Reset puts the base body back and does not write until Save is pressed again.

## Layers

The preview stacks images in this order:

1. Backpack, when that extra is chosen
2. Base body
3. Pants or skirt
4. Shirt or dress
5. Shoes
6. Hairstyle
7. Other accessories

The plaid dress covers both top and bottom. Front, side, and back use the 3D turnarounds. Grey clothes, shoes, glasses, the bow, and the backpack are stand-ins until those renders exist.
