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

## Preview

The trainer is one 3D figure. Drag it to turn. The shoes are part of the trainer, so there is no shoes menu. Hair sits on the head, and the dango stick and swirl candy stay in one hand.

The plaid dress is short enough that the denim shorts still show underneath. Picking a separate bottom takes the dress off. Tee, hoodie, joggers, skirt, glasses, the bow, and the backpack are simple stand-in shapes. The option pictures still use the original turnaround art.
