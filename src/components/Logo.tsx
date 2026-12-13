import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import type { GradientPair } from '../theme';
import { logoPlate, logoRing, logoText, logoViewBox } from './logoPaths';

const LOGO_ASPECT = 103 / 272;

type LogoProps = {
  width?: number;
  // Plate = "stroke inner". A gradient wins over the flat color when given.
  plateColor?: string;
  plateGradient?: GradientPair;
  // Ring = "stroke outer". Hide it on light backgrounds with null.
  ringColor?: string | null;
  textColor?: string;
};

export function Logo({
  width = 132,
  plateColor = '#1D1D1F',
  plateGradient,
  ringColor = '#F5F5F7',
  textColor = '#F5F5F7',
}: LogoProps) {
  const plateFill = plateGradient ? 'url(#logo-plate-gradient)' : plateColor;
  return (
    <Svg
      accessibilityLabel="Find the Liar"
      width={width}
      height={width * LOGO_ASPECT}
      viewBox={logoViewBox}
    >
      {plateGradient ? (
        <Defs>
          <SvgLinearGradient id="logo-plate-gradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={plateGradient[0]} />
            <Stop offset="1" stopColor={plateGradient[1]} />
          </SvgLinearGradient>
        </Defs>
      ) : null}
      <Path d={logoPlate.d} fill={plateFill} />
      {ringColor ? <Path d={logoRing.d} fill={ringColor} /> : null}
      {logoText.map((glyph, index) => (
        <Path
          key={index}
          d={glyph.d}
          fill={textColor}
          fillRule={glyph.evenodd ? 'evenodd' : 'nonzero'}
        />
      ))}
    </Svg>
  );
}
