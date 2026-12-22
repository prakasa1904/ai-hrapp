import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';

import { activeEmployeesOptions, type ReferenceEmployee } from '../../shared/lib/reference-api';
import { formatFullName } from '../../shared/lib/format';
import { Input } from '../../shared/ui/input';
import { Skeleton } from '../../shared/ui/skeleton';

export interface EmployeeSearchProps {
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  className?: string;
  onSelect: (employeeId: string) => void;
  placeholder?: string;
  value: string;
}

export function EmployeeSearch({ 'aria-describedby': describedBy, 'aria-invalid': ariaInvalid, className, onSelect, placeholder = 'Search employees…', value }: EmployeeSearchProps) {
  const employees = useQuery(activeEmployeesOptions());
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const listId = useId();

  const selected = useMemo(
    () => (employees.data ?? []).find((employee) => employee.id === value),
    [employees.data, value],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const pool = employees.data ?? [];
    if (term === '') {
      return pool;
    }
    return pool.filter((employee) => {
      const name = formatFullName(employee.firstName, employee.lastName).toLowerCase();
      return name.includes(term) || employee.email.toLowerCase().includes(term);
    });
  }, [employees.data, query]);

  const inputValue = value !== '' && selected !== undefined ? formatFullName(selected.firstName, selected.lastName) : query;

  const choose = (employee: ReferenceEmployee | undefined) => {
    if (employee === undefined) {
      return;
    }
    setQuery('');
    setOpen(false);
    setHighlighted(-1);
    onSelect(employee.id);
  };

  const moveHighlight = (delta: number) => {
    if (filtered.length === 0) {
      setHighlighted(-1);
      return;
    }
    setOpen(true);
    setHighlighted((current) => {
      const next = current + delta;
      if (next < 0) {
        return filtered.length - 1;
      }
      if (next >= filtered.length) {
        return 0;
      }
      return next;
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveHighlight(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveHighlight(-1);
    } else if (event.key === 'Enter') {
      if (open && highlighted >= 0 && highlighted < filtered.length) {
        event.preventDefault();
        choose(filtered[highlighted]);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setHighlighted(-1);
    }
  };

  const highlightedOption = filtered[highlighted];
  const activeId = highlightedOption === undefined ? undefined : `${listId}-option-${highlightedOption.id}`;

  return (
    <div className={['relative', className ?? ''].join(' ')}>
      <Input
        aria-activedescendant={activeId}
        aria-autocomplete="list"
        aria-describedby={describedBy}
        aria-expanded={open}
        aria-invalid={ariaInvalid}
        aria-controls={listId}
        autoComplete="off"
        onBlur={() => { setOpen(false); }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          if (value !== '') {
            onSelect('');
          }
          setHighlighted(-1);
        }}
        onFocus={() => { setOpen(true); }}
        onKeyDown={handleKeyDown}
        placeholder={selected === undefined ? placeholder : ''}
        role="combobox"
        value={inputValue}
      />
      {open && employees.isLoading ? (
        <div aria-hidden="true" className="absolute inset-x-0 top-full z-10 mt-1 rounded-md border border-border bg-surface p-2 shadow-dialog">
          <Skeleton className="h-8 w-full" />
        </div>
      ) : (
        open && (
          <ul
            aria-orientation="vertical"
            id={listId}
            role="listbox"
            tabIndex={-1}
            className="absolute inset-x-0 top-full z-10 mt-1 max-h-56 overflow-y-auto rounded-md border border-border bg-surface py-1 shadow-dialog"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">No active employees found</li>
            ) : (
              filtered.map((employee, _index) => (
                <li
                  aria-selected={employee.id === value}
                  className={[
                    'flex cursor-pointer items-center gap-3 px-3 py-2 text-sm',
                    employee.id === value ? 'bg-muted text-foreground' : 'text-slate-600 hover:bg-muted hover:text-foreground',
                  ].join(' ')}
                  id={`${listId}-option-${employee.id}`}
                  key={employee.id}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    choose(employee);
                  }}
                  role="option"
                >
                  <span className="text-sm font-medium">{formatFullName(employee.firstName, employee.lastName)}</span>
                  <span className="text-xs text-muted-foreground">{employee.email}</span>
                </li>
              ))
            )}
          </ul>
        )
      )}
    </div>
  );
}
