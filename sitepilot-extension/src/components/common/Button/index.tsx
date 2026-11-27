import { useState, useEffect } from 'react';
import { INBtnProps } from '@/models/atoms';

export default function GBtn(props: INBtnProps) {
  const [color, setColor] = useState<string>('');

  useEffect(() => {
    setColor(() => {
      let newColor = props.primary
        ? 'btn primary'
        : props.ghost
          ? 'btn ghost'
          : '';
      if (props.sm) {
        newColor += ' sm';
      }

      if (props.className) {
        newColor += ` ${props.className}`;
      }

      return newColor;
    });
  }, [props.className, props.primary, props.ghost, props.sm]);

  function handleAction(e: any) {
    e.preventDefault();
    if (props.action && !props.disabled) {
      props.action();
    }
  }

  return (
    <>
      {props.href ? (
        <a
          href={props.href}
          className={color}
          onClick={handleAction}
          target={props._blank ? '_blank' : ''}
        >
          {props.children}
        </a>
      ) : (
        <div className={color} onClick={handleAction}>
          {props.children}
        </div>
      )}
    </>
  );
}

GBtn.defaultProps = {
  styles: {},
  className: '',
  children: null,
  primary: false,
  ghost: false,
  sm: false,
  disabled: false,
  href: '',
  _blank: false,
  action: () => {},
};
