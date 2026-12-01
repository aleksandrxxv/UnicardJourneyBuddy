import { SvgXml } from 'react-native-svg';
import * as icons from '@/assets/figmaIcons';

export type IconName = keyof typeof icons;

interface Props {
  name: IconName;
  /** Square icons: one size. Wide artwork (e.g. the map) passes width and height instead. */
  size?: number;
  width?: number;
  height?: number;
}

/** Renders an icon exported from the Figma file at the size used in the design. */
export function Icon({ name, size = 24, width = size, height = size }: Props) {
  return <SvgXml xml={icons[name]} width={width} height={height} />;
}
