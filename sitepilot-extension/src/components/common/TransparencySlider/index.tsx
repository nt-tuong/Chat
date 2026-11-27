import { useEffect, useRef } from 'react';

// Constants
import { MAX_RANGE, MIN_RANGE, PERCENT } from '@/constants';

// Styles
import styles from '@/styles/components/TransparencySlider/index.module.css';

interface ITransparencySliderProps {
  min: number;
  max: number;
  label?: string;
  value?: number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const GTransparencySlider = ({
  min = MIN_RANGE,
  max = MAX_RANGE,
  label = '',
  value,
  onChange,
}: ITransparencySliderProps) => {
  const sliderRef = useRef<HTMLInputElement>(null);

  const updateSliderBackground = (input: HTMLInputElement) => {
    const val = Number(input.value);
    const percent = ((val - min) / (max - min)) * PERCENT;
    input.style.background = `linear-gradient(to right, #666666 ${percent}%, #d0d0d0 ${percent}%)`; // update slider background
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSliderBackground(e.target);
    onChange?.(e);
  };

  useEffect(() => {
    if (sliderRef.current) {
      updateSliderBackground(sliderRef.current);
    }
  }, [value, min, max]);

  return (
    <div className={styles.transparencySliderContainer}>
      {label && <label>{label}</label>}
      <div className={styles.controlWrapper}>
        <div className={`${styles.stripedSquare}`} />
        <div className={styles.sliderContainer}>
          <input
            ref={sliderRef}
            className={styles.transparencySlider}
            type='range'
            min={min}
            max={max}
            onChange={handleChange}
            {...(value ? { value } : {})}
          />
        </div>
        <div className={`${styles.roundedSquare}`} />
      </div>
    </div>
  );
};

export default GTransparencySlider;
