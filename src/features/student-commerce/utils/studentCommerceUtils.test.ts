import { studentCommerceMock } from '../fixtures/studentCommerce.fixtures';
import {
  calculateBalanceAfterTopUp,
  filterCoursesByCatalogTab,
  filterTransactions,
  formatVnd,
} from './studentCommerceUtils';

describe('student commerce utils', () => {
  it('formats Vietnamese money values', () => {
    expect(formatVnd(2500000)).toBe('2.500.000đ');
    expect(formatVnd(-3000000)).toBe('-3.000.000đ');
  });

  it('filters wallet transactions by direction', () => {
    expect(filterTransactions(studentCommerceMock.transactions, 'all')).toHaveLength(5);
    expect(filterTransactions(studentCommerceMock.transactions, 'credit')).toHaveLength(3);
    expect(filterTransactions(studentCommerceMock.transactions, 'debit')).toHaveLength(2);
  });

  it('calculates balance after top-up', () => {
    expect(calculateBalanceAfterTopUp({ ...studentCommerceMock.wallet, balance: 500000 }, 2000000)).toBe(
      2500000,
    );
  });

  it('filters catalog tabs from course status', () => {
    expect(filterCoursesByCatalogTab(studentCommerceMock.courses, 'registration').map((item) => item.courseId)).toEqual([
      'basic',
    ]);
    expect(filterCoursesByCatalogTab(studentCommerceMock.courses, 'active').map((item) => item.courseId)).toEqual([
      'advanced',
      'expert',
    ]);
    expect(filterCoursesByCatalogTab(studentCommerceMock.courses, 'ended').map((item) => item.courseId)).toEqual([
      'ended-basic',
      'ended-advanced',
    ]);
  });

});
