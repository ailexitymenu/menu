import Image from 'next/image';
import { create } from 'qrcode';
import stand from './hero.webp';
import { demo } from '@/lib/demo';
import { menuUrl } from '@/lib/env';
import { rupees } from '@/lib/format';
import { DietMark } from '../icons';

// The photo has a blank code plate and a blank phone screen. These place live content on them, in perspective.
const ON_PLATE = 'matrix3d(0.7201038,-0.02279506,0,-0.0001740109,-0.02795828,0.8507115,0,0.000006705921,0,0,1,0,399.3414,278.7104,0,1)';
const ON_SCREEN = 'matrix3d(0.8052131,0.01273823,0,0.00009723646,0.02396772,0.7856169,0,-0.00002986422,0,0,1,0,36.8064,191.5149,0,1)';
const placed = 'absolute left-0 top-0 origin-top-left';

/** A real, scannable code for the demo menu, drawn while the page is built. */
function QrCode() {
  const { size, data } = create(menuUrl(demo.slug), { errorCorrectionLevel: 'M' }).modules;
  let path = '';
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let run = 0;
      while (x + run < size && data[y * size + x + run]) run++;
      if (run) path += `M${x} ${y}h${run}v1h-${run}z`;
      x += run;
    }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ transform: ON_PLATE }} className={`${placed} h-[200px] w-[200px]`}>
      <path d={path} fill="#171717" />
    </svg>
  );
}

function Screen() {
  return (
    <div style={{ transform: ON_SCREEN }} className={`${placed} h-[468px] w-[216px] overflow-hidden rounded-[28px] bg-white px-4 pt-9`}>
      <p className="display text-[2.1rem]">{demo.name}</p>
      <ul className="mt-4">
        {demo.dishes.map((d) => (
          <li key={d.name} className="flex items-center gap-2 border-t border-line py-3">
            <div className="min-w-0 flex-1">
              <DietMark veg className="h-2.5 w-2.5" />
              <p className="mt-1 truncate text-[0.8125rem] font-semibold leading-tight">{d.name}</p>
              <p className="relative mt-0.5 text-[0.8125rem] leading-tight">
                {d.oldPrice ? (
                  <>
                    <span className="animate-price-old">{rupees(d.oldPrice)}</span>
                    <span className="absolute left-0 font-semibold text-accent-deep opacity-0 animate-price-new">{rupees(d.price)}</span>
                  </>
                ) : (
                  rupees(d.price)
                )}
              </p>
            </div>
            <Image src={d.image} alt="" width={60} height={60} className="h-[60px] w-[60px] object-cover" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Laid out on a 640px square and scaled to fit each screen. */
export function HeroVisual() {
  return (
    <div
      role="img"
      aria-label="An orange QR code stand on a cafe table, next to a phone showing the Demo Cafe menu"
      className="mx-auto h-[328px] w-[328px] select-none min-[400px]:h-[368px] min-[400px]:w-[368px] sm:h-[576px] sm:w-[576px] lg:h-[448px] lg:w-[448px] xl:h-[640px] xl:w-[640px]"
    >
      <div className="relative h-[640px] w-[640px] origin-top-left scale-[0.5125] min-[400px]:scale-[0.575] sm:scale-90 lg:scale-[0.7] xl:scale-100">
        <Image src={stand} alt="" priority className="h-full w-full" />
        <QrCode />
        <Screen />
        {/* Splits the photo into two upright panels. */}
        <div className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-white" />
      </div>
    </div>
  );
}
