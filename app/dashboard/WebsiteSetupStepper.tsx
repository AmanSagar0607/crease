'use client';

import type { ReactNode } from 'react';
import { Check, CircleDashed } from 'lucide-react';
import { Stepper, StepperNav, StepperItem, StepperTrigger, StepperIndicator, StepperTitle, StepperPanel, StepperContent } from '@/components/reui/stepper';
import styles from './website-setup-stepper.module.css';

const steps = ['Add website', 'Verify domain', 'Install tracker', 'First event'];

export default function WebsiteSetupStepper({ value, onChange, completedSteps, children }: {
  value: number;
  completedSteps?: number[];
  onChange?: (value: number) => void;
  children: ReactNode;
}) {
  return (
    <Stepper value={value} onValueChange={onChange} orientation="horizontal" className={styles.layout}
      indicators={{ completed: <Check size={12} />, inactive: <CircleDashed size={12} /> }}>
      <StepperNav className={styles.nav} aria-label="Website setup progress">
        {steps.map((title, index) => (
          <StepperItem key={title} step={index + 1} completed={completedSteps?.includes(index + 1)} disabled={value === 1 ? index !== 0 : index === 0} className={styles.item}>
            <StepperTrigger className={styles.trigger}>
              <StepperIndicator className={styles.indicator} />
              <StepperTitle className="sr-only">{title}</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperNav>
      <p className={styles.progress} aria-live="polite">Step {value} of {steps.length} · {steps[value - 1]}</p>
      <StepperPanel className={styles.panel}>
        {steps.map((title, index) => <StepperContent key={title} value={index + 1}>{value === index + 1 ? children : null}</StepperContent>)}
      </StepperPanel>
    </Stepper>
  );
}
