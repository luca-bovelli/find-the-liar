declare module '*.svg' {
  import type { FC } from 'react';
  import type { SvgProps } from 'react-native-svg';
  const content: FC<SvgProps>;
  export default content;
}

declare module 'react-native-web' {
  import type { ReactElement } from 'react';
  export function unstable_createElement(
    type: string,
    props?: Record<string, unknown>,
  ): ReactElement;
}
