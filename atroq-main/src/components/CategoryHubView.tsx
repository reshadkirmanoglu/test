// src/components/CategoryHubView.tsx
// Routes each Teacher sidebar category to its dedicated specialist Bento Dashboard.

import React from 'react';
import { User, Test } from '../types';
import type { TeacherHubCategoryId } from '../lib/teacherCategories';
import { TestEngineeringDashboard } from './dashboards/TestEngineeringDashboard';
import { ExamsDashboard } from './dashboards/ExamsDashboard';
import { TeachingDashboard } from './dashboards/TeachingDashboard';

interface CategoryHubViewProps {
  categoryId: TeacherHubCategoryId;
  user: User;
  onSelectTab: (tab: string) => void;
  onOpenTest?: (testId: string) => void;
  onShareTest?: (test: Test) => void;
  onPrintTest?: (test: Test) => void;
  onViewResults?: (testId: string) => void;
}

export const CategoryHubView: React.FC<CategoryHubViewProps> = ({
  categoryId,
  user,
  onSelectTab,
  onOpenTest,
  onShareTest,
  onPrintTest,
  onViewResults,
}) => {
  const sharedProps = {
    user,
    onSelectTab,
    onOpenTest,
    onShareTest,
    onPrintTest,
    onViewResults,
  };

  if (categoryId === 'cat_test_engineering') {
    return <TestEngineeringDashboard {...sharedProps} />;
  }

  if (categoryId === 'cat_exams') {
    return <ExamsDashboard {...sharedProps} />;
  }

  if (categoryId === 'cat_teaching') {
    return <TeachingDashboard {...sharedProps} />;
  }

  return null;
};
