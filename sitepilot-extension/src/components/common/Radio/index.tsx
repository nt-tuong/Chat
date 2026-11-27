import { INRadioItemProps, INRadioProps } from '@/models/atoms';

export default function GRadio(props: INRadioProps) {
  function selected(item: INRadioItemProps) {
    if (props.selected && !item.disabled) {
      props.selected(item);
    }
  }

  return (
    <>
      {props.items && (
        <div className={props.className}>
          {props.items?.map((item, i) => {
            return (
              <div
                key={i}
                className={`radio ${i === 0 ? 'first' : ''}
                 ${i === props.items.length - 1 ? 'last' : ''} 
                 ${item.value === props.defaultValue ? 'selected' : ''} 
                 ${props.lg ? 'lg' : ''} 
                 ${item.disabled ? 'disabled' : ''}`}
                onClick={() => {
                  selected(item);
                }}
              >
                {item.name}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

GRadio.defaultProps = {
  styles: {},
  className: '',
  children: null,
  items: [],
  defaultValue: null,
  lg: false,
  selected: () => {},
};
