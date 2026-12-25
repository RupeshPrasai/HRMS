'use client';

import { useState } from 'react';
import { OrganizationUnit, OrganizationUnitType } from '@/types/organization';

interface OrganizationTreeProps {
  units: OrganizationUnit[];
  onSelectUnit: (unit: OrganizationUnit) => void;
  selectedUnitId?: string;
}

const typeIcons: Record<OrganizationUnitType, string> = {
  company: '🏢',
  division: '📊',
  department: '👥',
  location: '📍',
  'business-unit': '🎯',
  'cost-center': '💰',
  'job-family': '👔',
};

function TreeNode({ unit, onSelectUnit, selectedUnitId, level = 0 }: {
  unit: OrganizationUnit;
  onSelectUnit: (unit: OrganizationUnit) => void;
  selectedUnitId?: string;
  level?: number;
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasChildren = unit.children && unit.children.length > 0;

  return (
    <div>
      <div
        onClick={() => onSelectUnit(unit)}
        className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-lg transition ${
          selectedUnitId === unit.id
            ? 'bg-indigo-100 text-indigo-900 font-semibold'
            : 'hover:bg-gray-100 text-gray-700'
        }`}
        style={{ paddingLeft: `${12 + level * 16}px` }}
      >
        {hasChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="p-0 hover:bg-gray-200 rounded"
          >
            {isExpanded ? '▼' : '▶'}
          </button>
        )}
        {!hasChildren && <span className="w-4" />}
        <span className="text-lg">{typeIcons[unit.type]}</span>
        <div className="flex-1 min-w-0">
          <p className="truncate text-sm font-medium">{unit.name}</p>
          <p className="text-xs opacity-70">{unit.code}</p>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div>
          {unit.children!.map((child) => (
            <TreeNode
              key={child.id}
              unit={child}
              onSelectUnit={onSelectUnit}
              selectedUnitId={selectedUnitId}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function OrganizationTree({ units, onSelectUnit, selectedUnitId }: OrganizationTreeProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-4 max-h-96 overflow-y-auto">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">Organization Structure</h3>
      <div className="space-y-1">
        {units.map((unit) => (
          <TreeNode
            key={unit.id}
            unit={unit}
            onSelectUnit={onSelectUnit}
            selectedUnitId={selectedUnitId}
          />
        ))}
      </div>
    </div>
  );
}
