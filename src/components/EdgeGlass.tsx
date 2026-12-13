import { Platform, StyleSheet, View } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { variableBlurSupported } from '../../modules/variable-blur';

type EdgeGlassProps = {
  // Which screen edge the glass is pinned to. 'top' = strongest blur at
  // the top, decaying downward; 'bottom' mirrors it.
  edge: 'top' | 'bottom';
  // How far (px) the glass reaches past the bar's content edge.
  extension?: number;
};

// Approximated progressive blur for native: stacked BlurViews, each
// masked by a gradient over a shrinking band, so the perceived radius
// decays along the gradient. The color tint covers the same span.
// (The web build has its own implementation with real backdrop-filters.)
const LAYERS = [
  { intensity: 8, to: 1 },
  { intensity: 16, to: 0.62 },
  { intensity: 30, to: 0.38 },
];

export function EdgeGlass({ edge, extension = 36 }: EdgeGlassProps) {
  const anchor =
    edge === 'top'
      ? { top: 0, bottom: -extension }
      : { top: -extension, bottom: 0 };
  const start = edge === 'top' ? { x: 0.5, y: 0 } : { x: 0.5, y: 1 };
  const end = edge === 'top' ? { x: 0.5, y: 1 } : { x: 0.5, y: 0 };

  return (
    <View style={[styles.wrap, anchor]} pointerEvents="none">
      {Platform.OS === 'android' && variableBlurSupported ? null : Platform.OS === 'android' ? (
        // Android <13 without the AGSL shader: a stack of uniform-blur
        // strips with stepped intensities — a discretized progressive
        // blur. The tint gradient hides most of the banding. On 13+ the
        // VariableBlurContainer shader blurs the scroll content itself,
        // so the glass only draws the tint here.
        <View
          style={[
            StyleSheet.absoluteFill,
            { flexDirection: 'column-reverse' },
            edge === 'bottom' && { flexDirection: 'column' },
          ]}
        >
          {[2, 5, 9, 14, 21, 30].map((intensity) => (
            <BlurView
              key={intensity}
              intensity={intensity}
              tint="dark"
              experimentalBlurMethod="dimezisBlurView"
              style={styles.strip}
            />
          ))}
        </View>
      ) : (
        LAYERS.map((layer, index) => (
          <MaskedView
            key={index}
            style={StyleSheet.absoluteFill}
            maskElement={
              <LinearGradient
                colors={['#FFFFFF', '#FFFFFF', 'transparent']}
                locations={[0, Math.max(layer.to - 0.25, 0), layer.to]}
                start={start}
                end={end}
                style={StyleSheet.absoluteFill}
              />
            }
          >
            <BlurView intensity={layer.intensity} tint="dark" style={StyleSheet.absoluteFill} />
          </MaskedView>
        ))
      )}
      <LinearGradient
        colors={['rgba(15, 15, 18, 0.82)', 'rgba(15, 15, 18, 0.55)', 'rgba(15, 15, 18, 0)']}
        locations={[0, 0.45, 1]}
        start={start}
        end={end}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  strip: {
    flex: 1,
  },
});
