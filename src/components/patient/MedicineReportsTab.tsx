import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { FolderPlus, Upload, Edit, Trash2, FileText, Calendar, User as UserIcon, Building2, Pill, FileImage, Eye, X } from 'lucide-react';
import { medicineReportsService, MedicineReportFolder, MedicineReport } from '../../services/medicineReportsService';

interface MedicineReportsTabProps {
  user: User;
}

const MedicineReportsTab: React.FC<MedicineReportsTabProps> = ({ user }) => {
  const [folders, setFolders] = useState<MedicineReportFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<MedicineReportFolder | null>(null);
  const [reports, setReports] = useState<MedicineReport[]>([]);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [editingFolder, setEditingFolder] = useState<MedicineReportFolder | null>(null);
  const [editingReport, setEditingReport] = useState<MedicineReport | null>(null);
  const [viewingReport, setViewingReport] = useState<MedicineReport | null>(null);
  const [folderForm, setFolderForm] = useState({ name: '', description: '' });
  const [reportForm, setReportForm] = useState({
    folder_id: '',
    report_name: '',
    doctor_name: '',
    hospital_name: '',
    report_date: '',
    report_type: '',
    diagnosis: '',
    prescribed_medicines: '',
    dosage_instructions: '',
    notes: '',
    image_file: null as File | null
  });

  useEffect(() => {
    loadFolders();
  }, [user.id]);

  useEffect(() => {
    if (selectedFolder) {
      loadReports(selectedFolder.id);
    }
  }, [selectedFolder]);

  const loadFolders = async () => {
    try {
      const data = await medicineReportsService.getFolders(user.id);
      setFolders(data);
    } catch (error) {
      console.error('Error loading folders:', error);
    }
  };

  const loadReports = async (folderId: string) => {
    try {
      const data = await medicineReportsService.getReports(folderId);
      setReports(data);
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  };

  const handleFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingFolder) {
        await medicineReportsService.updateFolder(editingFolder.id, folderForm.name, folderForm.description);
      } else {
        await medicineReportsService.createFolder(user.id, folderForm.name, folderForm.description);
      }
      await loadFolders();
      setShowFolderForm(false);
      setEditingFolder(null);
      setFolderForm({ name: '', description: '' });
    } catch (error) {
      console.error('Error saving folder:', error);
      alert('Error saving folder');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportForm.folder_id) {
      alert('Please select a folder');
      return;
    }

    try {
      let imageData = '';
      let imageName = '';
      let imageType = '';

      if (reportForm.image_file) {
        imageData = await medicineReportsService.convertImageToBase64(reportForm.image_file);
        imageName = reportForm.image_file.name;
        imageType = reportForm.image_file.type;
      }

      const reportData = {
        folder_id: reportForm.folder_id,
        user_id: user.id,
        report_name: reportForm.report_name,
        doctor_name: reportForm.doctor_name,
        hospital_name: reportForm.hospital_name,
        report_date: reportForm.report_date,
        report_type: reportForm.report_type,
        diagnosis: reportForm.diagnosis,
        prescribed_medicines: reportForm.prescribed_medicines,
        dosage_instructions: reportForm.dosage_instructions,
        notes: reportForm.notes,
        image_data: imageData,
        image_name: imageName,
        image_type: imageType
      };

      if (editingReport) {
        await medicineReportsService.updateReport(editingReport.id, reportData);
      } else {
        await medicineReportsService.createReport(reportData);
      }

      if (selectedFolder) {
        await loadReports(selectedFolder.id);
      }
      setShowReportForm(false);
      setEditingReport(null);
      setReportForm({
        folder_id: '',
        report_name: '',
        doctor_name: '',
        hospital_name: '',
        report_date: '',
        report_type: '',
        diagnosis: '',
        prescribed_medicines: '',
        dosage_instructions: '',
        notes: '',
        image_file: null
      });
    } catch (error) {
      console.error('Error saving report:', error);
      alert('Error saving report');
    }
  };

  const handleDeleteFolder = async (folder: MedicineReportFolder) => {
    if (confirm(`Delete folder "${folder.folder_name}" and all its reports?`)) {
      try {
        await medicineReportsService.deleteFolder(folder.id);
        await loadFolders();
        if (selectedFolder?.id === folder.id) {
          setSelectedFolder(null);
          setReports([]);
        }
      } catch (error) {
        console.error('Error deleting folder:', error);
        alert('Error deleting folder');
      }
    }
  };

  const handleDeleteReport = async (report: MedicineReport) => {
    if (confirm(`Delete report "${report.report_name}"?`)) {
      try {
        await medicineReportsService.deleteReport(report.id);
        await loadReports(selectedFolder!.id);
      } catch (error) {
        console.error('Error deleting report:', error);
        alert('Error deleting report');
      }
    }
  };

  const handleEditFolder = (folder: MedicineReportFolder) => {
    setEditingFolder(folder);
    setFolderForm({ name: folder.folder_name, description: folder.description || '' });
    setShowFolderForm(true);
  };

  const handleEditReport = (report: MedicineReport) => {
    setEditingReport(report);
    setReportForm({
      folder_id: report.folder_id,
      report_name: report.report_name,
      doctor_name: report.doctor_name || '',
      hospital_name: report.hospital_name || '',
      report_date: report.report_date || '',
      report_type: report.report_type || '',
      diagnosis: report.diagnosis || '',
      prescribed_medicines: report.prescribed_medicines || '',
      dosage_instructions: report.dosage_instructions || '',
      notes: report.notes || '',
      image_file: null
    });
    setShowReportForm(true);
  };

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#0B0D10' }}>
      <div className="mb-8">
        <h2 className="text-4xl font-bold mb-3" style={{ 
          color: '#FF0080', 
          filter: 'drop-shadow(0 0 20px rgba(255,0,128,0.8))',
          textShadow: '0 0 30px rgba(255,0,128,0.6)'
        }}>📋 Medicine Reports</h2>
        <p className="text-lg" style={{ 
          color: '#00FFFF',
          filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.6))',
          textShadow: '0 0 15px rgba(0,255,255,0.4)'
        }}>Organize and manage your medical reports</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Folders Panel */}
        <div className="lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold" style={{ color: '#00FF7F' }}>Folders</h3>
            <button
              onClick={() => setShowFolderForm(true)}
              className="px-4 py-2 rounded-xl flex items-center transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                color: '#FFFFFF',
                border: '2px solid #FF4500',
                boxShadow: '0 0 20px rgba(255,69,0,0.6)'
              }}
            >
              <FolderPlus className="h-4 w-4 mr-2" />
              New Folder
            </button>
          </div>

          <div className="space-y-3">
            {folders.map((folder) => (
              <div
                key={folder.id}
                className={`p-4 rounded-xl cursor-pointer transition-all duration-300`}
                style={{
                  backgroundColor: selectedFolder?.id === folder.id 
                    ? 'rgba(0, 255, 255, 0.15)' 
                    : 'rgba(17, 20, 24, 0.9)',
                  border: selectedFolder?.id === folder.id 
                    ? '3px solid #00FFFF' 
                    : '1px solid rgba(0, 255, 255, 0.3)',
                  boxShadow: selectedFolder?.id === folder.id 
                    ? '0 0 25px rgba(0, 255, 255, 0.8)' 
                    : '0 4px 16px rgba(0, 0, 0, 0.3)'
                }}
                onClick={() => setSelectedFolder(folder)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold" style={{ color: '#EAEAEA' }}>{folder.folder_name}</h4>
                    {folder.description && (
                      <p className="text-sm mt-1" style={{ color: '#A1A1AA' }}>{folder.description}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditFolder(folder);
                      }}
                      style={{ color: '#FFD60A' }}
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFolder(folder);
                      }}
                      style={{ color: '#E63946' }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reports Panel */}
        <div className="lg:col-span-2">
          {selectedFolder ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold" style={{ color: '#FF69B4' }}>
                  Reports in "{selectedFolder.folder_name}"
                </h3>
                <button
                  onClick={() => setShowReportForm(true)}
                  className="px-4 py-2 rounded-xl flex items-center transition-all duration-300"
                  style={{
                    background: 'linear-gradient(135deg, #32CD32, #00FF7F)',
                    color: '#000000',
                    border: '2px solid #32CD32',
                    boxShadow: '0 0 20px rgba(50,205,50,0.6)'
                  }}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Report
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="p-4 rounded-xl transition-all duration-300"
                    style={{
                      backgroundColor: 'rgba(17, 20, 24, 0.9)',
                      border: '1px solid rgba(255, 105, 180, 0.3)',
                      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
                    }}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center">
                        <FileText className="h-5 w-5 mr-2" style={{ color: '#00FFFF' }} />
                        <h4 className="font-semibold" style={{ color: '#EAEAEA' }}>{report.report_name}</h4>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewingReport(report)}
                          style={{ color: '#00FF7F' }}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEditReport(report)}
                          style={{ color: '#FFD60A' }}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteReport(report)}
                          style={{ color: '#E63946' }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      {report.doctor_name && (
                        <div className="flex items-center">
                          <UserIcon className="h-3 w-3 mr-2" style={{ color: '#A1A1AA' }} />
                          <span style={{ color: '#A1A1AA' }}>Dr. {report.doctor_name}</span>
                        </div>
                      )}
                      {report.report_date && (
                        <div className="flex items-center">
                          <Calendar className="h-3 w-3 mr-2" style={{ color: '#A1A1AA' }} />
                          <span style={{ color: '#A1A1AA' }}>{new Date(report.report_date).toLocaleDateString()}</span>
                        </div>
                      )}
                      {report.image_data && (
                        <div className="flex items-center">
                          <FileImage className="h-3 w-3 mr-2" style={{ color: '#A1A1AA' }} />
                          <span style={{ color: '#A1A1AA' }}>Has attachment</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 mx-auto mb-4" style={{ color: '#6B7280' }} />
              <p style={{ color: '#6B7280' }}>Select a folder to view reports</p>
            </div>
          )}
        </div>
      </div>

      {/* Folder Form Modal */}
      {showFolderForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 p-6 rounded-xl w-full max-w-md">
            <h3 className="text-lg font-bold mb-4" style={{ color: '#EAEAEA' }}>
              {editingFolder ? 'Edit Folder' : 'Create New Folder'}
            </h3>
            <form onSubmit={handleFolderSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2" style={{ color: '#EAEAEA' }}>Folder Name</label>
                <input
                  type="text"
                  required
                  value={folderForm.name}
                  onChange={(e) => setFolderForm({ ...folderForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '1px solid rgba(161, 161, 170, 0.3)',
                    color: '#EAEAEA'
                  }}
                />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2" style={{ color: '#EAEAEA' }}>Description</label>
                <textarea
                  value={folderForm.description}
                  onChange={(e) => setFolderForm({ ...folderForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl h-20"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '1px solid rgba(161, 161, 170, 0.3)',
                    color: '#EAEAEA'
                  }}
                />
              </div>
              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl"
                  style={{
                    background: 'linear-gradient(135deg, #32CD32, #00FF7F)',
                    color: '#000000'
                  }}
                >
                  {editingFolder ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFolderForm(false);
                    setEditingFolder(null);
                    setFolderForm({ name: '', description: '' });
                  }}
                  className="flex-1 py-2 rounded-xl"
                  style={{
                    backgroundColor: 'rgba(107, 114, 128, 0.3)',
                    color: '#A1A1AA'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Form Modal */}
      {showReportForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-gray-800 p-6 rounded-xl w-full max-w-2xl m-4">
            <h3 className="text-lg font-bold mb-4" style={{ color: '#EAEAEA' }}>
              {editingReport ? 'Edit Report' : 'Upload New Report'}
            </h3>
            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Select Folder *</label>
                  <select
                    required
                    value={reportForm.folder_id}
                    onChange={(e) => setReportForm({ ...reportForm, folder_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '1px solid rgba(161, 161, 170, 0.3)',
                      color: '#EAEAEA'
                    }}
                  >
                    <option value="">Choose folder...</option>
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>{folder.folder_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Report Name *</label>
                  <input
                    type="text"
                    required
                    value={reportForm.report_name}
                    onChange={(e) => setReportForm({ ...reportForm, report_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '1px solid rgba(161, 161, 170, 0.3)',
                      color: '#EAEAEA'
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Doctor Name</label>
                  <input
                    type="text"
                    value={reportForm.doctor_name}
                    onChange={(e) => setReportForm({ ...reportForm, doctor_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '1px solid rgba(161, 161, 170, 0.3)',
                      color: '#EAEAEA'
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Hospital/Clinic</label>
                  <input
                    type="text"
                    value={reportForm.hospital_name}
                    onChange={(e) => setReportForm({ ...reportForm, hospital_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '1px solid rgba(161, 161, 170, 0.3)',
                      color: '#EAEAEA'
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Report Date</label>
                  <input
                    type="date"
                    value={reportForm.report_date}
                    onChange={(e) => setReportForm({ ...reportForm, report_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '1px solid rgba(161, 161, 170, 0.3)',
                      color: '#EAEAEA'
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Report Type</label>
                  <select
                    value={reportForm.report_type}
                    onChange={(e) => setReportForm({ ...reportForm, report_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '1px solid rgba(161, 161, 170, 0.3)',
                      color: '#EAEAEA'
                    }}
                  >
                    <option value="">Select Type</option>
                    <option value="Blood Test">Blood Test</option>
                    <option value="X-Ray">X-Ray</option>
                    <option value="MRI">MRI</option>
                    <option value="CT Scan">CT Scan</option>
                    <option value="Prescription">Prescription</option>
                    <option value="Consultation">Consultation</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Upload Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setReportForm({ ...reportForm, image_file: e.target.files?.[0] || null })}
                    className="w-full px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '1px solid rgba(161, 161, 170, 0.3)',
                      color: '#EAEAEA'
                    }}
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Diagnosis</label>
                <textarea
                  value={reportForm.diagnosis}
                  onChange={(e) => setReportForm({ ...reportForm, diagnosis: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl h-20"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '1px solid rgba(161, 161, 170, 0.3)',
                    color: '#EAEAEA'
                  }}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Prescribed Medicines</label>
                <textarea
                  value={reportForm.prescribed_medicines}
                  onChange={(e) => setReportForm({ ...reportForm, prescribed_medicines: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl h-20"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '1px solid rgba(161, 161, 170, 0.3)',
                    color: '#EAEAEA'
                  }}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Dosage Instructions</label>
                <textarea
                  value={reportForm.dosage_instructions}
                  onChange={(e) => setReportForm({ ...reportForm, dosage_instructions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl h-20"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '1px solid rgba(161, 161, 170, 0.3)',
                    color: '#EAEAEA'
                  }}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Notes</label>
                <textarea
                  value={reportForm.notes}
                  onChange={(e) => setReportForm({ ...reportForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl h-20"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '1px solid rgba(161, 161, 170, 0.3)',
                    color: '#EAEAEA'
                  }}
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl"
                  style={{
                    background: 'linear-gradient(135deg, #32CD32, #00FF7F)',
                    color: '#000000'
                  }}
                >
                  {editingReport ? 'Update Report' : 'Upload Report'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowReportForm(false);
                    setEditingReport(null);
                    setReportForm({
                      folder_id: '',
                      report_name: '',
                      doctor_name: '',
                      hospital_name: '',
                      report_date: '',
                      report_type: '',
                      diagnosis: '',
                      prescribed_medicines: '',
                      dosage_instructions: '',
                      notes: '',
                      image_file: null
                    });
                  }}
                  className="flex-1 py-2 rounded-xl"
                  style={{
                    backgroundColor: 'rgba(107, 114, 128, 0.3)',
                    color: '#A1A1AA'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Report Modal */}
      {viewingReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-gray-800 p-6 rounded-xl w-full max-w-4xl m-4 max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold" style={{ color: '#EAEAEA' }}>{viewingReport.report_name}</h3>
              <button
                onClick={() => setViewingReport(null)}
                style={{ color: '#E63946' }}
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                {viewingReport.doctor_name && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Doctor</label>
                    <p style={{ color: '#EAEAEA' }}>Dr. {viewingReport.doctor_name}</p>
                  </div>
                )}
                
                {viewingReport.hospital_name && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Hospital/Clinic</label>
                    <p style={{ color: '#EAEAEA' }}>{viewingReport.hospital_name}</p>
                  </div>
                )}
                
                {viewingReport.report_date && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Date</label>
                    <p style={{ color: '#EAEAEA' }}>{new Date(viewingReport.report_date).toLocaleDateString()}</p>
                  </div>
                )}
                
                {viewingReport.report_type && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Type</label>
                    <p style={{ color: '#EAEAEA' }}>{viewingReport.report_type}</p>
                  </div>
                )}
                
                {viewingReport.diagnosis && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Diagnosis</label>
                    <p style={{ color: '#EAEAEA' }}>{viewingReport.diagnosis}</p>
                  </div>
                )}
                
                {viewingReport.prescribed_medicines && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Prescribed Medicines</label>
                    <p style={{ color: '#EAEAEA' }}>{viewingReport.prescribed_medicines}</p>
                  </div>
                )}
                
                {viewingReport.dosage_instructions && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Dosage Instructions</label>
                    <p style={{ color: '#EAEAEA' }}>{viewingReport.dosage_instructions}</p>
                  </div>
                )}
                
                {viewingReport.notes && (
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#A1A1AA' }}>Notes</label>
                    <p style={{ color: '#EAEAEA' }}>{viewingReport.notes}</p>
                  </div>
                )}
              </div>
              
              {viewingReport.image_data && (
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: '#A1A1AA' }}>Report Image</label>
                  <img
                    src={viewingReport.image_data}
                    alt={viewingReport.image_name}
                    className="w-full rounded-xl border"
                    style={{ border: '1px solid rgba(161, 161, 170, 0.3)' }}
                  />
                  <p className="text-xs mt-2" style={{ color: '#6B7280' }}>{viewingReport.image_name}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicineReportsTab;