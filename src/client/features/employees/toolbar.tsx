import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import type { ListEmployeesQuery } from '../../../shared/contracts/employee.contract';

import { Skeleton } from '../../shared/ui/skeleton';
import { Input } from '../../shared/ui/input';
import { Select } from '../../shared/ui/select';

import { useAllDepartments } from './hooks';
import { useDebouncedValue } from './use-debounce';

export function EmployeesToolbar() {
  const search = useSearch({ from: '/employees' });
  const navigate = useNavigate({ from: '/employees' });
  const [queryText, setQueryText] = useState(search.search ?? '');
  const debouncedText = useDebouncedValue(queryText, 300);
  const lastPushed = useRef(search.search ?? '');

  useEffect(() => {
    const next = debouncedText.trim() === '' ? undefined : debouncedText.trim();
    if (next !== lastPushed.current) {
      lastPushed.current = next === undefined ? '' : next;
      void navigate({
        replace: true,
        search: { ...search, search: next, page: 1 },
      });
    }
  }, [debouncedText, navigate, search]);

  useEffect(() => {
    const external = search.search ?? '';
    if (external !== queryText && debouncedText === queryText) {
      lastPushed.current = external;
      setQueryText(external);
    }
  }, [debouncedText, queryText, search.search]);

  const departments = useAllDepartments();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="w-64 sm:w-80">
        <Input
          aria-label="Search employees"
          className="w-full"
          onChange={(event) => {
            setQueryText(event.target.value);
          }}
          placeholder="Search by name or email"
          type="search"
          value={queryText}
        />
      </div>
      <div className="sm:w-56">
        {departments.isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <Select
            aria-label="Filter by department"
            onChange={(event) => {
              void navigate({
                replace: true,
                search: {
                  ...search,
                  departmentId: event.target.value === '' ? undefined : event.target.value,
                  page: 1,
                },
              });
            }}
            value={search.departmentId ?? ''}
          >
            <option value="">All departments</option>
            {departments.data?.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </Select>
        )}
      </div>
      <div className="w-40 sm:w-44">
        <Select
          aria-label="Filter by status"
          onChange={(event) => {
            void navigate({
              replace: true,
              search: {
                ...search,
                status: event.target.value === '' ? undefined : (event.target.value as ListEmployeesQuery['status']),
                page: 1,
              },
            });
          }}
          value={search.status ?? ''}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="on_leave">On leave</option>
          <option value="terminated">Terminated</option>
        </Select>
      </div>
      <div className="w-40 sm:w-44">
        <Select
          aria-label="Filter by employment type"
          onChange={(event) => {
            void navigate({
              replace: true,
              search: {
                ...search,
                employmentType: event.target.value === '' ? undefined : (event.target.value as ListEmployeesQuery['employmentType']),
                page: 1,
              },
            });
          }}
          value={search.employmentType ?? ''}
        >
          <option value="">All types</option>
          <option value="full_time">Full time</option>
          <option value="part_time">Part time</option>
          <option value="contract">Contract</option>
          <option value="intern">Intern</option>
        </Select>
      </div>
    </div>
  );
}
