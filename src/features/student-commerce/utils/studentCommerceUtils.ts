import type { Href } from 'expo-router';

import { studentCommerceMock } from '../fixtures/studentCommerce.fixtures';
import type {
  CourseCatalogTab,
  CourseView,
  TransactionFilter,
  WalletSummaryView,
  WalletTransactionView,
} from '../types';

export function asHref(path: string) {
  return path as Href;
}

export function getCommerceState() {
  return studentCommerceMock;
}

export function getEnrollment(enrollmentId?: string) {
  const state = getCommerceState();
  return (
    state.enrollments.find((item) => item.enrollmentId === enrollmentId) ??
    state.enrollments[0]
  );
}

export function formatVnd(amount: number) {
  return `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;
}

export function filterTransactions(
  transactions: WalletTransactionView[],
  filter: TransactionFilter,
) {
  if (filter === 'credit') return transactions.filter((item) => item.direction === 'CREDIT');
  if (filter === 'debit') return transactions.filter((item) => item.direction === 'DEBIT');
  return transactions;
}

export function calculateBalanceAfterTopUp(wallet: WalletSummaryView, amount: number) {
  return wallet.balance + amount;
}

export function filterCoursesByCatalogTab(courses: CourseView[], tab: CourseCatalogTab) {
  return courses.filter((course) => course.catalogStatus === tab);
}

export function getCourse(courses: CourseView[], courseId?: string) {
  return courses.find((course) => course.courseId === courseId) ?? courses[0];
}
