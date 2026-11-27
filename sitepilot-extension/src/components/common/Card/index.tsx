import { INCardProps } from '@/models/atoms';

export default function GCard(props: INCardProps) {
  return (
    <>
      <div className='card'>{props.children}</div>
    </>
  );
}

GCard.defaultProps = {
  styles: {},
  className: '',
  children: null,
};
