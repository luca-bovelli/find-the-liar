import { useContext, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, type, type GradientPair } from '../theme';
import { HeroGlow } from './HeroGlow';
import { PageContext, useColumn } from './Page';

// Fallboard's hero (dist/index.html .hero): a page that opens on something
// of its own, as an album does, centred, its colours glowing behind the
// heading, from the top of the screen and out across the column's margins,
// over 1.25 × (the hero + 120 px) (HeroGlow). Pass `hero` to its Page so
// the top fade lets the glow through.

type HeroProps = {
  gradient: GradientPair;
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

export function Hero({ gradient, title, subtitle, children }: HeroProps) {
  const { top } = useContext(PageContext);
  const column = useColumn();
  const [height, setHeight] = useState(0);
  return (
    <View style={styles.hero} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      {height ? (
        <HeroGlow
          gradient={gradient}
          frame={{
            top: -top,
            left: -column.paddingLeft,
            right: -column.paddingRight,
            height: (height + 120) * 1.25,
          }}
        />
      ) : null}
      {children}
      <View style={styles.text}>
        <Text style={[styles.title, font(type.title, 700)]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, font(type.m)]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 20,
  },
  text: {
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  title: {
    color: colors.t1,
    textAlign: 'center',
    lineHeight: Math.round(type.title * 1.15),
    // web: Fallboard balances its headings' lines
    ...({ textWrap: 'balance' } as object),
  },
  subtitle: {
    color: colors.t2,
    textAlign: 'center',
  },
});
