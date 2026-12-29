'use client';

import { useSyncExternalStore } from 'react';

import { DashboardCard } from '@/components/dashboard-card/dashboard-card';
import { calendarDurationBetween } from '@/lib/calendar';

const CAREER_START_DATE = new Date('2018-08-01');

function neverResubscribe() {
  return function unsubscribe() {};
}

function getFormattedDuration() {
  const { years, months, days } = calendarDurationBetween(
    CAREER_START_DATE,
    new Date(),
  );

  return `${years}y, ${months}m, ${days}d`;
}

function omitFromPrerenderedHtml() {
  return undefined;
}

export function TimeAsSoftwareEngineer() {
  const formattedDuration = useSyncExternalStore<string | undefined>(
    neverResubscribe,
    getFormattedDuration,
    omitFromPrerenderedHtml,
  );

  return (
    <DashboardCard
      header="Time as Software Engineer"
      metric={formattedDuration}
    />
  );
}
