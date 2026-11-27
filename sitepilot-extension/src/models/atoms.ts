import { ReactNode, CSSProperties } from 'react';

export interface ICommonOutProps {
  styles: CSSProperties; // add styles
  className: string | ''; // add className
  children?: ReactNode; // add children with type ReactNode
}

export interface INBtnProps extends ICommonOutProps {
  primary: boolean | false;
  ghost: boolean | false;
  sm: boolean | false;
  disabled: boolean | false;
  href: string | '';
  _blank: boolean | false;
  action: () => void; // Function
}

export interface INCardProps extends ICommonOutProps {}

export interface INRadioItemProps {
  name: string;
  value: string;
  disabled: boolean;
}

export interface INRadioProps extends ICommonOutProps {
  items: INRadioItemProps[];
  defaultValue: string | null;
  lg: boolean | false;
  selected: (item: INRadioItemProps) => void; // Function
}
