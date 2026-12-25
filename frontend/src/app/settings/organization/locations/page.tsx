'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';

export default function LocationsSettingsPage() {
  const [locations, setLocations] = useState([
    {
      id: 1,
      name: 'Headquarters',
      code: 'HQ-01',
      city: 'New York',
      country: 'USA',
      status: 'Active',
      employees: 125,
    },
    {
      id: 2,
      name: 'Regional Office',
      code: 'RO-01',
      city: 'Los Angeles',
      country: 'USA',
      status: 'Active',
      employees: 65,
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    city: '',
    country: '',
  });

  const handleAddLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.code) {
      if (editingId) {
        setLocations(locations.map(l =>
          l.id === editingId
            ? { ...l, name: formData.name, code: formData.code, city: formData.city, country: formData.country }
            : l
        ));
        alert('Location updated!');
      } else {
        setLocations([...locations, { id: Date.now(), name: formData.name, code: formData.code, city: formData.city, country: formData.country, status: 'Active', employees: 0 }]);
        alert('Location added!');
      }
      setFormData({ name: '', code: '', city: '', country: '' });
      setEditingId(null);
      setShowForm(false);
    }
  };

  const handleEdit = (id: number) => {
    const loc = locations.find(l => l.id === id);
    if (loc) {
      setFormData({ name: loc.name, code: loc.code, city: loc.city, country: loc.country });
      setEditingId(id);
      setShowForm(true);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure?')) {
      setLocations(locations.filter(l => l.id !== id));
      alert('Deleted!');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Locations</h2>
          <p className="text-gray-600 mt-1">Manage physical work sites and office locations</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Add Location
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleAddLocation} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter location name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="Enter location code"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="Enter city"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                <input
                  type="text"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  placeholder="Enter country"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
              >
                Add Location
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-2 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Location Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">City</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Country</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Employees</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {locations.map((location) => (
              <tr key={location.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{location.name}</td>
                <td className="px-6 py-4 text-gray-600">{location.code}</td>
                <td className="px-6 py-4 text-gray-600">{location.city}</td>
                <td className="px-6 py-4 text-gray-600">{location.country}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold text-xs rounded-full">
                    {location.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-600">{location.employees}</td>
                <td className="px-6 py-4">
                  <ActionButtons
                    onEdit={() => handleEdit(loc.id)}
                    onDelete={() => handleDelete(loc.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
