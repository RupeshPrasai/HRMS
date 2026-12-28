'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ActionIcon } from '@/components/ActionButtons';
import { useActionStyle } from '@/lib/actionStyle';

interface Company {
  id: string;
  name: string;
  code: string;
  industry?: string;
  country?: string;
  logo_url?: string;
  child_companies?: Company[];
}

interface NodeProps {
  company: Company;
  depth: number;
  orgId: string;
  onDelete: (companyId: string) => void;
  onAddChild: (parentId: string) => void;
  onEdit: (companyId: string) => void;
}

const HEADER_COLORS = ['header-level-1', 'header-level-2', 'header-level-3'];
const LINE = 'bg-gray-400';

function countDescendants(company: Company): number {
  return (company.child_companies || []).reduce((sum, c) => sum + 1 + countDescendants(c), 0);
}

function ChartNode({ company, depth, orgId, onDelete, onAddChild, onEdit }: NodeProps) {
  const [expanded, setExpanded] = useState(true);
  const actionStyle = useActionStyle();
  const iconStyle = actionStyle === 'text' || actionStyle === 'iconText' ? 'outline' : actionStyle;
  const children = company.child_companies || [];
  const hasChildren = children.length > 0;

  return (
    <div className="flex flex-col items-center">
      <div className="group relative w-56 rounded-md shadow-md overflow-hidden border border-gray-200 bg-white">
        <div
          className={`${HEADER_COLORS[Math.min(depth, HEADER_COLORS.length - 1)]} text-center px-3 py-2`}
        >
          <div className="flex items-center justify-center gap-2">
            {company.logo_url && (
              <img src={company.logo_url} alt="" className="w-6 h-6 rounded bg-white object-contain shrink-0" />
            )}
            <p className="text-sm font-semibold leading-tight">{company.name}</p>
          </div>
        </div>
        <div className="px-3 py-2 text-center">
          <p className="text-xs font-semibold text-gray-800">{company.code}</p>
          {company.industry && <p className="text-xs text-gray-500 truncate">{company.industry}</p>}
          {company.country && <p className="text-xs text-gray-500">📍 {company.country}</p>}
        </div>

        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition">
          <Link
            href={`/hr/organization/${orgId}/company/${company.id}?embedded=true`}
            className="w-6 h-6 flex items-center justify-center rounded bg-white/90 hover:bg-white text-xs shadow"
            title="View company"
          >
            👁️
          </Link>
          <button
            onClick={() => onEdit(company.id)}
            className="w-6 h-6 flex items-center justify-center rounded bg-white/90 hover:bg-white text-xs shadow"
            title="Edit company"
          >
            <ActionIcon kind="edit" variant={iconStyle} />
          </button>
          <button
            onClick={() => onAddChild(company.id)}
            className="w-6 h-6 flex items-center justify-center rounded bg-white/90 hover:bg-white text-xs shadow"
            title="Add child company"
          >
            ➕
          </button>
          <button
            onClick={() => onDelete(company.id)}
            className="w-6 h-6 flex items-center justify-center rounded bg-white/90 hover:bg-white text-xs shadow"
            title="Delete company"
          >
            <ActionIcon kind="delete" variant={iconStyle} />
          </button>
        </div>
      </div>

      {hasChildren && (
        <>
          <div className={`w-px h-3 ${LINE}`} />
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-5 h-5 rounded-full border border-gray-400 bg-white text-gray-600 text-xs leading-none flex items-center justify-center hover:bg-gray-100"
            title={expanded ? 'Collapse' : `Expand (${countDescendants(company)} below)`}
          >
            {expanded ? '−' : '+'}
          </button>
          {expanded && <div className={`w-px h-3 ${LINE}`} />}
        </>
      )}

      {hasChildren && expanded && (
        <div className="flex">
          {children.map((child, index) => {
            const only = children.length === 1;
            const first = index === 0;
            const last = index === children.length - 1;
            return (
              <div key={child.id} className="relative flex flex-col items-center px-4 pt-3">
                {!only && (
                  <div
                    className={`absolute top-0 h-px ${LINE} ${
                      first ? 'left-1/2 right-0' : last ? 'left-0 right-1/2' : 'left-0 right-0'
                    }`}
                  />
                )}
                <div className={`absolute top-0 left-1/2 w-px h-3 ${LINE}`} />
                <ChartNode
                  company={child}
                  depth={depth + 1}
                  orgId={orgId}
                  onDelete={onDelete}
                  onAddChild={onAddChild}
                  onEdit={onEdit}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface CompanyHierarchyTreeProps {
  companies: Company[];
  orgId: string;
  onDelete: (companyId: string) => void;
  onAddChild: (parentId: string) => void;
  onEdit: (companyId: string) => void;
}

export default function CompanyHierarchyTree({
  companies,
  orgId,
  onDelete,
  onAddChild,
  onEdit,
}: CompanyHierarchyTreeProps) {
  const [zoom, setZoom] = useState(1);

  if (companies.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <div className="text-5xl mb-4">🏢</div>
        <p className="text-gray-600">No companies found</p>
        <p className="text-sm text-gray-500 mt-2">
          Create a company to get started with the organizational hierarchy
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Company Structure</h3>
          <p className="text-sm text-gray-600">
            Hover a box for actions. Use the − / + circle to collapse or expand a branch.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(1)))}
            className="w-8 h-8 rounded border border-gray-300 hover:bg-gray-100 font-semibold"
            title="Zoom out"
          >
            −
          </button>
          <button
            onClick={() => setZoom(1)}
            className="px-2 h-8 rounded border border-gray-300 hover:bg-gray-100 text-xs font-semibold"
            title="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.1).toFixed(1)))}
            className="w-8 h-8 rounded border border-gray-300 hover:bg-gray-100 font-semibold"
            title="Zoom in"
          >
            +
          </button>
        </div>
      </div>

      <div className="border border-gray-200 rounded-lg bg-gray-50 overflow-auto p-8">
        <div className="flex justify-center min-w-max gap-12" style={{ zoom }}>
          {companies.map((company) => (
            <ChartNode
              key={company.id}
              company={company}
              depth={0}
              orgId={orgId}
              onDelete={onDelete}
              onAddChild={onAddChild}
              onEdit={onEdit}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
