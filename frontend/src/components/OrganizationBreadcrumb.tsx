'use client';

import { BreadcrumbItem } from '@/types/organization';

interface OrganizationBreadcrumbProps {
  items: BreadcrumbItem[];
  onNavigate: (item: BreadcrumbItem) => void;
}

const typeColors: Record<string, string> = {
  company: 'text-blue-600',
  division: 'text-purple-600',
  department: 'text-green-600',
  location: 'text-orange-600',
  'business-unit': 'text-red-600',
  'cost-center': 'text-yellow-600',
  'job-family': 'text-pink-600',
};

export function OrganizationBreadcrumb({ items, onNavigate }: OrganizationBreadcrumbProps) {
  if (items.length === 0) return null;

  return (
    <nav className="bg-white rounded-lg shadow-sm px-4 py-3 mb-6">
      <ol className="flex items-center gap-2 flex-wrap">
        {items.map((item, index) => (
          <li key={item.id} className="flex items-center gap-2">
            <button
              onClick={() => onNavigate(item)}
              className={`${typeColors[item.type]} hover:underline font-medium text-sm`}
            >
              {item.name}
            </button>
            {index < items.length - 1 && (
              <span className="text-gray-400">/</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
