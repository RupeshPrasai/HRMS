'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import Link from 'next/link';

export default function OrganizationManagementPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated) {
    return <PageLoader />;
  }

  const managementModules = [
    {
      title: 'Business Units',
      description: 'Manage operating divisions and business units',
      icon: '🏢',
      href: '/hr/organization-management/business-units',
      count: 2,
    },
    {
      title: 'Divisions',
      description: 'Organizational groupings and structures',
      icon: '📊',
      href: '/hr/organization-management/divisions',
      count: 2,
    },
    {
      title: 'Locations',
      description: 'Physical work sites and branches',
      icon: '📍',
      href: '/hr/organization-management/locations',
      count: 1,
    },
    {
      title: 'Job Families',
      description: 'Job classifications and categories',
      icon: '💼',
      href: '/hr/organization-management/job-families',
      count: 1,
    },
    {
      title: 'Jobs',
      description: 'Job definitions and requirements',
      icon: '📋',
      href: '/hr/organization-management/jobs',
      count: 2,
    },
    {
      title: 'Grades',
      description: 'Compensation grades and salary bands',
      icon: '💎',
      href: '/hr/organization-management/grades',
      count: 3,
    },
    {
      title: 'Positions',
      description: 'Approved job slots and vacancies',
      icon: '📌',
      href: '/hr/organization-management/positions',
      count: 2,
    },
    {
      title: 'Organization Tree',
      description: 'Versioned hierarchy and structure',
      icon: '🌳',
      href: '/hr/organization-management/org-tree',
      count: 0,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Organization Management</h1>
              <p className="text-gray-600 mt-1">Configure organizational structure, jobs, grades, and positions</p>
            </div>
            <Link href="/dashboard">
              <button className="text-indigo-600 hover:text-indigo-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-12">
        {/* Introduction */}
        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg p-6 mb-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Enterprise Organization Setup</h2>
          <p className="text-gray-700">
            Build a comprehensive organizational structure following enterprise HRMS best practices. Define your business units, divisions, locations, job families, compensation grades, and approved positions.
          </p>
        </div>

        {/* Module Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {managementModules.map((module, idx) => (
            <Link key={idx} href={module.href}>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-indigo-300 transition cursor-pointer h-full">
                <div className="text-4xl mb-3">{module.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{module.title}</h3>
                <p className="text-sm text-gray-600 mb-4">{module.description}</p>
                <div className="pt-4 border-t border-gray-100">
                  <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold">
                    {module.count} records
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Quick Reference */}
        <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Configuration Workflow</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              { num: '1', title: 'Business Units', desc: 'Create operating divisions' },
              { num: '2', title: 'Divisions', desc: 'Group with departments' },
              { num: '3', title: 'Locations', desc: 'Define work sites' },
              { num: '4', title: 'Jobs & Grades', desc: 'Define compensation' },
              { num: '5', title: 'Positions', desc: 'Approve job slots' },
            ].map((step, idx) => (
              <div key={idx} className="text-center">
                <div className="flex items-center justify-center mb-3">
                  <div className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">
                    {step.num}
                  </div>
                  {idx < 4 && <div className="w-8 h-1 bg-indigo-300 ml-2 md:ml-0 md:absolute md:left-1/2"></div>}
                </div>
                <h4 className="font-semibold text-gray-900">{step.title}</h4>
                <p className="text-xs text-gray-600 mt-1">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
