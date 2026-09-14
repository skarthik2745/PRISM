import React, { useState, useEffect } from 'react';
import { User, MedicalReport } from '../../types';
import { Upload, FileText, Image, File, Calendar, Tag, MessageSquare, Search, Filter, FolderPlus, Folder, Eye, Download, Trash2, X, ZoomIn, ChevronLeft, ChevronRight, Share, Lock, MapPin, Phone, Globe } from 'lucide-react';
import { medicalDocumentsService, MedicalDocumentFolder, MedicalDocument } from '../../services/medicalDocumentsService';

interface MedicalReportsProps {
  user: User;
}

interface DocumentFolder {
  id: string;
  name: string;
  createdAt: string;
}

interface EnhancedMedicalReport extends MedicalReport {
  folderId?: string;
  caption: string;
  tags: string[];
  fileData?: string;
  fileName: string;
  fileSize: number;
  sharedWithDoctor: boolean;
}

const MedicalReports: React.FC<MedicalReportsProps> = ({ user }) => {
  const [reports, setReports] = useState<MedicalDocument[]>([]);
  const [folders, setFolders] = useState<MedicalDocumentFolder[]>([]);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingReport, setEditingReport] = useState<MedicalDocument | null>(null);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'oldest'>('latest');
  const [filterBy, setFilterBy] = useState<'all' | 'image' | 'pdf' | 'document'>('all');
  const [previewModal, setPreviewModal] = useState<{ report: MedicalDocument; page: number } | null>(null);
  const [uploadData, setUploadData] = useState({
    caption: '',
    type: 'other' as 'prescription' | 'lab' | 'xray' | 'other',
    tags: '',
    file: null as File | null,
    folderId: '',
    sharedWithDoctor: false
  });
  const [newFolderName, setNewFolderName] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hospitals, setHospitals] = useState<any[]>([]);

  useEffect(() => {
    loadFolders();
    loadDocuments();
  }, [user.id]);

  const loadFolders = async () => {
    try {
      const data = await medicalDocumentsService.getFolders(user.id);
      setFolders(data);
    } catch (error) {
      console.error('Error loading folders:', error);
    }
  };

  const loadDocuments = async () => {
    try {
      const data = await medicalDocumentsService.getDocuments(user.id, selectedFolder || undefined);
      setReports(data);
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  useEffect(() => {
    if (folders.length > 0) {
      loadDocuments();
    }
  }, [selectedFolder]);

  const handleSearchHospitals = async () => {
    if (!searchLocation.trim()) return;
    
    setIsSearching(true);
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [{
            role: 'user',
            content: `Find 5 different test laboratories in ${searchLocation} with unique addresses. Return ONLY a valid JSON array: [{"id":"1","name":"City Diagnostic Lab","address":"123 Main Street, ${searchLocation}","phone":"555-0101","website":"https://citylab.com","latitude":40.7128,"longitude":-74.0060,"type":"Laboratory"},{"id":"2","name":"MedTest Center","address":"456 Health Avenue, ${searchLocation}","phone":"555-0102","website":"https://medtest.com","latitude":40.7589,"longitude":-73.9851,"type":"Laboratory"},{"id":"3","name":"QuickLab Diagnostics","address":"789 Care Boulevard, ${searchLocation}","phone":"555-0103","website":"https://quicklab.com","latitude":40.7505,"longitude":-73.9934,"type":"Laboratory"},{"id":"4","name":"Advanced Test Lab","address":"321 Wellness Street, ${searchLocation}","phone":"555-0104","website":"https://advancedlab.com","latitude":40.7831,"longitude":-73.9712,"type":"Laboratory"},{"id":"5","name":"Premier Lab Services","address":"654 Medical Plaza, ${searchLocation}","phone":"555-0105","website":"https://premierlab.com","latitude":40.7549,"longitude":-73.9840,"type":"Laboratory"}]. No other text.`
          }],
          temperature: 0.1,
          max_tokens: 800
        })
      });
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.choices && data.choices[0] && data.choices[0].message) {
        const content = data.choices[0].message.content.trim();
        console.log('Raw API response:', content);
        
        try {
          // Try direct parsing first
          const hospitalsData = JSON.parse(content);
          if (Array.isArray(hospitalsData) && hospitalsData.length > 0) {
            console.log('Successfully parsed:', hospitalsData);
            setHospitals(hospitalsData.slice(0, 10));
            return;
          }
        } catch (e) {
          console.log('Direct parsing failed, trying cleanup...');
        }
        
        try {
          // Clean and try again
          let cleanContent = content.replace(/```json\n?|```\n?/g, '');
          const jsonMatch = cleanContent.match(/\[.*\]/s);
          if (jsonMatch) {
            cleanContent = jsonMatch[0];
            console.log('Extracted JSON:', cleanContent);
            const hospitalsData = JSON.parse(cleanContent);
            if (Array.isArray(hospitalsData) && hospitalsData.length > 0) {
              console.log('Successfully parsed after cleanup:', hospitalsData);
              setHospitals(hospitalsData.slice(0, 10));
              return;
            }
          }
        } catch (e) {
          console.log('Cleanup parsing also failed:', e);
        }
        
        console.log('No valid data found, showing empty results');
        setHospitals([]);
      } else {
        throw new Error('Invalid API response');
      }
    } catch (error) {
      console.error('Laboratory search failed:', error);
      setHospitals([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!uploadData.file || !uploadData.caption) {
      alert('Please fill in all required fields and select a file.');
      return;
    }

    try {
      const fileData = await medicalDocumentsService.convertFileToBase64(uploadData.file);
      
      const documentData = {
        user_id: user.id,
        folder_id: uploadData.folderId || undefined,
        title: uploadData.caption,
        caption: uploadData.caption,
        document_type: uploadData.type,
        tags: uploadData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        file_data: fileData,
        file_name: uploadData.file.name,
        file_size: uploadData.file.size,
        file_type: uploadData.file.type,
        shared_with_doctor: uploadData.sharedWithDoctor
      };

      await medicalDocumentsService.createDocument(documentData);
      await loadDocuments();
      
      setUploadData({
        caption: '',
        type: 'other',
        tags: '',
        file: null,
        folderId: '',
        sharedWithDoctor: false
      });
      setShowUploadForm(false);
    } catch (error) {
      console.error('Error uploading document:', error);
      alert('Error uploading document');
    }
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await medicalDocumentsService.createFolder(user.id, newFolderName);
      await loadFolders();
      setNewFolderName('');
      setShowFolderForm(false);
    } catch (error) {
      console.error('Error creating folder:', error);
      alert('Error creating folder');
    }
  };

  const handleEditReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    
    try {
      let fileData = editingReport.file_data;
      let fileName = editingReport.file_name;
      let fileSize = editingReport.file_size;
      let fileType = editingReport.file_type;
      
      if (uploadData.file) {
        fileData = await medicalDocumentsService.convertFileToBase64(uploadData.file);
        fileName = uploadData.file.name;
        fileSize = uploadData.file.size;
        fileType = uploadData.file.type;
      }
      
      const updates = {
        title: uploadData.caption,
        caption: uploadData.caption,
        document_type: uploadData.type,
        tags: uploadData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        folder_id: uploadData.folderId || undefined,
        shared_with_doctor: uploadData.sharedWithDoctor,
        file_data: fileData,
        file_name: fileName,
        file_size: fileSize,
        file_type: fileType
      };

      await medicalDocumentsService.updateDocument(editingReport.id, updates);
      await loadDocuments();
      
      resetForm();
      setShowEditForm(false);
      setEditingReport(null);
    } catch (error) {
      console.error('Error updating document:', error);
      alert('Error updating document');
    }
  };

  const resetForm = () => {
    setUploadData({
      caption: '',
      type: 'other',
      tags: '',
      file: null,
      folderId: '',
      sharedWithDoctor: false
    });
  };

  const startEditReport = (report: MedicalDocument) => {
    setEditingReport(report);
    setUploadData({
      caption: report.caption,
      type: report.document_type,
      tags: report.tags.join(', '),
      file: null,
      folderId: report.folder_id || '',
      sharedWithDoctor: report.shared_with_doctor
    });
    setShowEditForm(true);
  };

  const deleteReport = async (id: string) => {
    if (confirm('Are you sure you want to delete this report?')) {
      try {
        await medicalDocumentsService.deleteDocument(id);
        await loadDocuments();
      } catch (error) {
        console.error('Error deleting document:', error);
        alert('Error deleting document');
      }
    }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext || '')) return <Image className="h-5 w-5 text-[#FF9F43]" />;
    if (ext === 'pdf') return <FileText className="h-5 w-5 text-[#FF4D4D]" />;
    return <File className="h-5 w-5 text-[#9FE3B2]" />;
  };

  const getFilePreview = (report: MedicalDocument) => {
    const ext = report.file_name.split('.').pop()?.toLowerCase();
    
    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext || '') && report.file_data) {
      return (
        <img 
          src={report.file_data} 
          alt={report.caption}
          className="w-full h-32 object-cover rounded-lg border-2 border-[#FF9F43]"
        />
      );
    }
    
    if (ext === 'pdf') {
      return (
        <div className="w-full h-32 bg-gradient-to-br from-[#FF4D4D]/20 to-[#E63946]/20 border-3 border-[#FF4D4D] rounded-lg flex items-center justify-center backdrop-blur-sm">
          <FileText className="h-12 w-12 text-[#FF4D4D] drop-shadow-[0_0_15px_rgba(255,77,77,0.4)]" />
          <span className="ml-2 text-[#FF4D4D] font-medium drop-shadow-[0_0_10px_rgba(255,77,77,0.3)]">PDF Document</span>
        </div>
      );
    }
    
    return (
      <div className="w-full h-32 bg-gradient-to-br from-[#1A1D23]/60 to-[#0B0D10]/60 border-3 border-[#9FE3B2] rounded-lg flex items-center justify-center backdrop-blur-sm">
        <File className="h-12 w-12 text-[#9FE3B2] drop-shadow-[0_0_15px_rgba(159,227,178,0.4)]" />
        <span className="ml-2 text-[#9FE3B2] font-medium drop-shadow-[0_0_10px_rgba(159,227,178,0.3)]">{report.file_name}</span>
      </div>
    );
  };

  const filteredReports = reports
    .filter(report => {
      if (selectedFolder && report.folder_id !== selectedFolder) return false;
      if (searchTerm && !report.caption.toLowerCase().includes(searchTerm.toLowerCase()) && 
          !report.file_name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterBy !== 'all') {
        const ext = report.file_name.split('.').pop()?.toLowerCase();
        if (filterBy === 'image' && !['jpg', 'jpeg', 'png', 'gif'].includes(ext || '')) return false;
        if (filterBy === 'pdf' && ext !== 'pdf') return false;
        if (filterBy === 'document' && ['jpg', 'jpeg', 'png', 'gif', 'pdf'].includes(ext || '')) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dateA = new Date(a.upload_date).getTime();
      const dateB = new Date(b.upload_date).getTime();
      return sortBy === 'latest' ? dateB - dateA : dateA - dateB;
    });

  const groupedReports = filteredReports.reduce((groups, report) => {
    const date = new Date(report.upload_date);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const monthYear = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    if (!groups[key]) {
      groups[key] = { monthYear, reports: [] };
    }
    groups[key].reports.push(report);
    return groups;
  }, {} as Record<string, { monthYear: string; reports: MedicalDocument[] }>);

  return (
    <div className="p-6 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold" style={{
          color: '#FF0080',
          filter: 'drop-shadow(0 0 20px rgba(255,0,128,0.8))',
          textShadow: '0 0 30px rgba(255,0,128,0.6)'
        }}>
          📋 Medical Reports & Documents
        </h2>
        <div className="flex gap-3">
          <button
            onClick={() => setShowFolderForm(!showFolderForm)}
            className="px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-bold"
            style={{
              background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
              color: '#000000',
              border: '2px solid #00FF7F',
              boxShadow: '0 0 25px rgba(0,255,127,0.6)'
            }}
          >
            <FolderPlus className="h-5 w-5 mr-2" />
            New Folder
          </button>
          <button
            onClick={() => setShowUploadForm(!showUploadForm)}
            className="px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-bold"
            style={{
              background: 'linear-gradient(135deg, #FF4500, #FF6347)',
              color: '#FFFFFF',
              border: '2px solid #FF4500',
              boxShadow: '0 0 25px rgba(255,69,0,0.6)'
            }}
          >
            <Upload className="h-5 w-5 mr-2" />
            Upload Document
          </button>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="rounded-2xl p-6 mb-6" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.9)',
        border: '3px solid #00FFFF',
        boxShadow: '0 0 30px rgba(0,255,255,0.6)',
        backdropFilter: 'blur(20px)'
      }}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="h-5 w-5 absolute left-3 top-3" style={{ color: '#00FFFF' }} />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl transition-all duration-300"
              style={{
                backgroundColor: 'rgba(26, 30, 36, 0.8)',
                border: '2px solid #9370DB',
                color: '#FFFFFF'
              }}
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'latest' | 'oldest')}
            className="px-4 py-3 rounded-xl transition-all duration-300"
            style={{
              backgroundColor: 'rgba(26, 30, 36, 0.8)',
              border: '2px solid #9370DB',
              color: '#FFFFFF'
            }}
          >
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
          </select>
          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value as any)}
            className="px-4 py-3 rounded-xl transition-all duration-300"
            style={{
              backgroundColor: 'rgba(26, 30, 36, 0.8)',
              border: '2px solid #9370DB',
              color: '#FFFFFF'
            }}
          >
            <option value="all">All Files</option>
            <option value="image">Images</option>
            <option value="pdf">PDFs</option>
            <option value="document">Documents</option>
          </select>
          <button
            onClick={() => setSelectedFolder(null)}
            className="px-4 py-3 rounded-xl transition-all duration-300 font-bold"
            style={{
              background: selectedFolder === null 
                ? 'linear-gradient(135deg, #FF1493, #FF69B4)' 
                : 'rgba(26, 30, 36, 0.8)',
              color: selectedFolder === null ? '#FFFFFF' : '#FF1493',
              border: '2px solid #FF1493',
              boxShadow: selectedFolder === null ? '0 0 20px rgba(255,20,147,0.6)' : 'none'
            }}
          >
            All Documents
          </button>
        </div>
      </div>

      {/* Folders Grid */}
      {folders.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-bold mb-4 text-[#FF9F43] drop-shadow-[0_0_15px_rgba(255,159,67,0.4)]">Folders</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {folders.map(folder => {
              const folderReports = reports.filter(r => r.folder_id === folder.id);
              return (
                <div
                  key={folder.id}
                  onClick={() => setSelectedFolder(folder.id)}
                  className={`p-4 rounded-lg border-4 cursor-pointer transition-all duration-300 backdrop-blur-sm ${
                    selectedFolder === folder.id 
                      ? 'border-[#FFD700] bg-gradient-to-br from-[#FFD700]/20 to-[#B8860B]/20' 
                      : 'border-[#FFD700] bg-gradient-to-br from-[#1A1D23]/60 to-[#0B0D10]/60'
                  }`}
                >
                  <Folder className="h-8 w-8 text-[#FF9F43] mx-auto mb-2 drop-shadow-[0_0_15px_rgba(255,159,67,0.4)]" />
                  <p className="text-sm font-bold text-center text-[#9FE3B2] drop-shadow-[0_0_10px_rgba(159,227,178,0.3)]">
                    {folder.folder_name}
                  </p>
                  <p className="text-xs font-bold text-center text-[#B87333] drop-shadow-[0_0_8px_rgba(184,115,51,0.3)]">
                    {folderReports.length} files
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Documents Timeline */}
      {selectedFolder && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-[#FF9F43] drop-shadow-[0_0_15px_rgba(255,159,67,0.4)]">
              {folders.find(f => f.id === selectedFolder)?.folder_name} Folder
            </h3>
            <button
              onClick={() => setSelectedFolder(null)}
              className="text-[#9FE3B2] hover:text-[#7FB685] text-sm font-bold transition-colors duration-300 drop-shadow-[0_0_10px_rgba(159,227,178,0.3)]"
            >
              ← Back to All Documents
            </button>
          </div>
        </div>
      )}

      {Object.keys(groupedReports).length === 0 ? (
        <div className="text-center py-12 text-[#9FE3B2]">
          <FileText className="h-16 w-16 mx-auto mb-4 text-[#FF9F43] drop-shadow-[0_0_20px_rgba(255,159,67,0.4)]" />
          <h3 className="text-lg font-bold mb-2 text-[#9FE3B2] drop-shadow-[0_0_15px_rgba(159,227,178,0.3)]">
            No documents found
          </h3>
          <p className="text-sm font-bold text-[#B87333] drop-shadow-[0_0_10px_rgba(184,115,51,0.3)]">
            Upload your medical reports and documents to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedReports).map(([key, group]) => (
            <div key={key}>
              <h3 className="text-lg font-bold text-[#FF9F43] mb-4 border-b border-[#B87333] pb-2 drop-shadow-[0_0_15px_rgba(255,159,67,0.4)]">
                {group.monthYear}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {group.reports.map((report) => (
                  <div key={report.id} className="rounded-2xl transition-all duration-300 hover:scale-105" style={{
                    backgroundColor: 'rgba(17, 20, 24, 0.9)',
                    backdropFilter: 'blur(20px)',
                    border: '3px solid #FF1493',
                    boxShadow: '0 0 30px rgba(255,20,147,0.6)'
                  }}>
                    {/* File Preview */}
                    <div className="p-4">
                      {getFilePreview(report)}
                    </div>
                    
                    {/* Document Info */}
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center">
                          {getFileIcon(report.file_name)}
                          <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full border backdrop-blur-sm ${
                            report.document_type === 'prescription' ? 'bg-[#7FB685]/20 text-[#9FE3B2] border-[#9FE3B2]' :
                            report.document_type === 'lab' ? 'bg-[#9FE3B2]/20 text-[#7FB685] border-[#7FB685]' :
                            report.document_type === 'xray' ? 'bg-[#FF9F43]/20 text-[#FF9F43] border-[#FF9F43]' :
                            'bg-[#B87333]/20 text-[#B87333] border-[#B87333]'
                          }`}>
                            {report.document_type.charAt(0).toUpperCase() + report.document_type.slice(1)}
                          </span>
                        </div>
                        <div className="flex items-center">
                          {report.shared_with_doctor ? (
                            <Share className="h-4 w-4 text-[#9FE3B2] drop-shadow-[0_0_10px_rgba(159,227,178,0.4)]" title="Shared with Doctor" />
                          ) : (
                            <Lock className="h-4 w-4 text-[#B87333] drop-shadow-[0_0_8px_rgba(184,115,51,0.3)]" title="Private" />
                          )}
                        </div>
                      </div>

                      <h4 className="font-bold mb-2 line-clamp-2" style={{
                        color: '#00FFFF',
                        filter: 'drop-shadow(0 0 12px rgba(0,255,255,0.8))',
                        textShadow: '0 0 20px rgba(0,255,255,0.6)'
                      }}>
                        {report.caption}
                      </h4>
                      
                      <div className="text-sm font-bold mb-3" style={{
                        color: '#FFD700',
                        filter: 'drop-shadow(0 0 10px rgba(255,215,0,0.6))'
                      }}>
                        <div className="flex items-center mb-1">
                          <Calendar className="h-3 w-3 mr-1" />
                          {new Date(report.upload_date).toLocaleDateString()} at {new Date(report.upload_date).toLocaleTimeString()}
                        </div>
                        <div>Size: {(report.file_size / 1024).toFixed(1)} KB</div>
                        {report.folder_id && (
                          <div className="flex items-center mt-1">
                            <Folder className="h-3 w-3 mr-1" />
                            {folders.find(f => f.id === report.folder_id)?.folder_name}
                          </div>
                        )}
                      </div>

                      {report.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {report.tags.map((tag, index) => (
                            <span key={index} className="px-2 py-1 bg-[#1A1D23]/60 text-[#FF9F43] text-xs rounded border border-[#B87333] backdrop-blur-sm drop-shadow-[0_0_8px_rgba(255,159,67,0.3)]">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-4 gap-2">
                        <button
                          onClick={() => setPreviewModal({ report, page: 1 })}
                          className="py-2 px-3 rounded-lg transition-all duration-300 text-xs flex items-center justify-center font-bold"
                          style={{
                            background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
                            color: '#FFFFFF',
                            border: '2px solid #9370DB',
                            boxShadow: '0 0 15px rgba(147,112,219,0.6)'
                          }}
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </button>
                        <button
                          onClick={() => startEditReport(report)}
                          className="py-2 px-3 rounded-lg transition-all duration-300 text-xs flex items-center justify-center font-bold"
                          style={{
                            background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
                            color: '#000000',
                            border: '2px solid #00FF7F',
                            boxShadow: '0 0 15px rgba(0,255,127,0.6)'
                          }}
                        >
                          <FileText className="h-3 w-3 mr-1" />
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = report.file_data;
                            link.download = report.file_name;
                            link.click();
                          }}
                          className="py-2 px-3 rounded-lg transition-all duration-300 text-xs flex items-center justify-center font-bold"
                          style={{
                            background: 'linear-gradient(135deg, #1E90FF, #00BFFF)',
                            color: '#FFFFFF',
                            border: '2px solid #1E90FF',
                            boxShadow: '0 0 15px rgba(30,144,255,0.6)'
                          }}
                        >
                          <Download className="h-3 w-3 mr-1" />
                          Download
                        </button>
                        <button
                          onClick={() => deleteReport(report.id)}
                          className="py-2 px-3 rounded-lg transition-all duration-300 text-xs flex items-center justify-center font-bold"
                          style={{
                            background: 'linear-gradient(135deg, #FF0080, #FF1493)',
                            color: '#FFFFFF',
                            border: '2px solid #FF0080',
                            boxShadow: '0 0 15px rgba(255,0,128,0.6)'
                          }}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Test Laboratory Finder */}
      <div className="mb-8 mt-12">
        <h3 className="text-2xl font-bold mb-6" style={{
          color: '#00FF7F',
          filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))',
          textShadow: '0 0 25px rgba(0,255,127,0.6)'
        }}>🧪 Test Laboratory Finder</h3>
        
        <div className="bg-gradient-to-br from-[#1A1D23]/80 to-[#0B0D10]/80 rounded-xl shadow-[0_0_30px_rgba(255,159,67,0.2)] p-6 mb-6 border-3 border-[#FF9F43] backdrop-blur-lg">
          <div className="flex gap-4">
            <input
              type="text"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              placeholder="Enter location (city, area, district)"
              className="flex-1 px-4 py-3 bg-[#1A1D23]/60 border-2 border-[#B87333] rounded-lg focus:ring-2 focus:ring-[#FF9F43] text-[#9FE3B2] placeholder-[#B87333] backdrop-blur-sm shadow-[0_0_15px_rgba(255,159,67,0.2)] focus:shadow-[0_0_25px_rgba(255,159,67,0.4)]"
              onKeyPress={(e) => e.key === 'Enter' && handleSearchHospitals()}
            />
            <button
              onClick={handleSearchHospitals}
              disabled={isSearching || !searchLocation.trim()}
              className="px-8 py-3 rounded-xl transition-all duration-300 flex items-center disabled:opacity-50 font-bold"
              style={{
                background: 'linear-gradient(135deg, #1E90FF, #00BFFF)',
                color: '#FFFFFF',
                border: '2px solid #1E90FF',
                boxShadow: '0 0 25px rgba(30,144,255,0.6)'
              }}
            >
              {isSearching ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              {isSearching ? 'Searching...' : 'Find Test Laboratories'}
            </button>
          </div>
        </div>

        {/* Hospital Results */}
        {hospitals.length > 0 && (
          <div>
            <h4 className="text-lg font-bold mb-4" style={{
              color: '#00FF7F',
              filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))'
            }}>
              Available Test Laboratories ({hospitals.length} found)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {hospitals.map((hospital) => (
                <div key={hospital.id} className="rounded-2xl p-6 transition-all duration-300 hover:scale-105" style={{
                  backgroundColor: 'rgba(17, 20, 24, 0.9)',
                  backdropFilter: 'blur(20px)',
                  border: '3px solid #00FFFF',
                  boxShadow: '0 0 30px rgba(0,255,255,0.6)'
                }}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <MapPin className="h-5 w-5 mr-2" style={{ color: '#00FFFF' }} />
                      <span className="text-xs font-medium px-2 py-1 rounded-full" style={{
                        backgroundColor: 'rgba(0, 255, 255, 0.2)',
                        color: '#00FFFF',
                        border: '1px solid #00FFFF'
                      }}>
                        {hospital.type || 'Laboratory'}
                      </span>
                    </div>
                  </div>
                  
                  <h4 className="text-lg font-bold mb-3" style={{
                    color: '#FF69B4',
                    filter: 'drop-shadow(0 0 15px rgba(255,105,180,0.8))',
                    textShadow: '0 0 25px rgba(255,105,180,0.6)'
                  }}>
                    {hospital.name}
                  </h4>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-start">
                      <MapPin className="h-4 w-4 mr-2 mt-0.5" style={{ color: '#FFD700' }} />
                      <span className="text-sm font-bold" style={{
                        color: '#EAEAEA'
                      }}>
                        {hospital.address}
                      </span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => window.open(`tel:${hospital.phone || '555-0000'}`)}
                      className="py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center font-bold"
                      style={{
                        background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
                        color: '#000000',
                        border: '2px solid #00FF7F',
                        boxShadow: '0 0 20px rgba(0,255,127,0.6)'
                      }}
                    >
                      <Phone className="h-4 w-4 mr-2" />
                      Call Now
                    </button>
                    <button
                      onClick={() => window.open(`https://maps.google.com/?q=${hospital.latitude || 40.7128},${hospital.longitude || -74.0060}`)}
                      className="py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center font-bold"
                      style={{
                        background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                        color: '#FFFFFF',
                        border: '2px solid #FF4500',
                        boxShadow: '0 0 20px rgba(255,69,0,0.6)'
                      }}
                    >
                      <MapPin className="h-4 w-4 mr-2" />
                      View Map
                    </button>
                  </div>
                  
                  {hospital.website && (
                    <button
                      onClick={() => window.open(hospital.website, '_blank')}
                      className="w-full mt-3 py-2 px-4 rounded-xl transition-all duration-300 flex items-center justify-center font-bold"
                      style={{
                        background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
                        color: '#FFFFFF',
                        border: '2px solid #9370DB',
                        boxShadow: '0 0 15px rgba(147,112,219,0.6)'
                      }}
                    >
                      <Globe className="h-4 w-4 mr-2" />
                      Visit Website
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Upload Form Modal */}
      {showUploadForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-8 max-w-md w-full mx-4 border-3 border-[#FF4500] backdrop-blur-xl">
            <h3 className="text-2xl font-bold mb-6" style={{ color: '#FF4500' }}>Upload Document</h3>
            <form onSubmit={handleFileUpload} className="space-y-4">
              <input
                type="text"
                placeholder="Document caption"
                value={uploadData.caption}
                onChange={(e) => setUploadData({...uploadData, caption: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
                required
              />
              <select
                value={uploadData.folderId}
                onChange={(e) => setUploadData({...uploadData, folderId: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
              >
                <option value="">No Folder (Root)</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>{folder.folder_name}</option>
                ))}
              </select>
              <select
                value={uploadData.type}
                onChange={(e) => setUploadData({...uploadData, type: e.target.value as any})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
              >
                <option value="other">Other</option>
                <option value="prescription">Prescription</option>
                <option value="lab">Lab Report</option>
                <option value="xray">X-Ray</option>
              </select>
              <input
                type="text"
                placeholder="Tags (comma separated)"
                value={uploadData.tags}
                onChange={(e) => setUploadData({...uploadData, tags: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
              />
              <input
                type="file"
                onChange={(e) => setUploadData({...uploadData, file: e.target.files?.[0] || null})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
                required
              />
              <div className="flex gap-4">
                <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-[#FF4500] text-white font-bold">Upload</button>
                <button type="button" onClick={() => setShowUploadForm(false)} className="flex-1 px-4 py-3 rounded-xl bg-gray-600 text-white">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Folder Form Modal */}
      {showFolderForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-8 max-w-md w-full mx-4 border-3 border-[#00FF7F] backdrop-blur-xl">
            <h3 className="text-2xl font-bold mb-6" style={{ color: '#00FF7F' }}>Create New Folder</h3>
            <form onSubmit={handleCreateFolder} className="space-y-4">
              <input
                type="text"
                placeholder="Folder name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
                required
              />
              <div className="flex gap-4">
                <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-[#00FF7F] text-black font-bold">Create</button>
                <button type="button" onClick={() => setShowFolderForm(false)} className="flex-1 px-4 py-3 rounded-xl bg-gray-600 text-white">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Form Modal */}
      {showEditForm && editingReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-8 max-w-md w-full mx-4 border-3 border-[#00FF7F] backdrop-blur-xl">
            <h3 className="text-2xl font-bold mb-6" style={{ color: '#00FF7F' }}>Edit Document</h3>
            <form onSubmit={handleEditReport} className="space-y-4">
              <input
                type="text"
                placeholder="Document caption"
                value={uploadData.caption}
                onChange={(e) => setUploadData({...uploadData, caption: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
                required
              />
              <select
                value={uploadData.folderId}
                onChange={(e) => setUploadData({...uploadData, folderId: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
              >
                <option value="">No Folder (Root)</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>{folder.folder_name}</option>
                ))}
              </select>
              <select
                value={uploadData.type}
                onChange={(e) => setUploadData({...uploadData, type: e.target.value as any})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
              >
                <option value="other">Other</option>
                <option value="prescription">Prescription</option>
                <option value="lab">Lab Report</option>
                <option value="xray">X-Ray</option>
              </select>
              <input
                type="text"
                placeholder="Tags (comma separated)"
                value={uploadData.tags}
                onChange={(e) => setUploadData({...uploadData, tags: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
              />
              <input
                type="file"
                onChange={(e) => setUploadData({...uploadData, file: e.target.files?.[0] || null})}
                className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border-2 border-[#9370DB] text-white"
              />
              <div className="flex gap-4">
                <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-[#00FF7F] text-black font-bold">Update</button>
                <button type="button" onClick={() => { setShowEditForm(false); setEditingReport(null); }} className="flex-1 px-4 py-3 rounded-xl bg-gray-600 text-white">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-8 max-w-4xl w-full mx-4 border-3 border-[#9370DB] backdrop-blur-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold" style={{ color: '#9370DB' }}>{previewModal.report.caption}</h3>
              <button onClick={() => setPreviewModal(null)} className="text-white hover:text-red-400">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="text-center">
              {previewModal.report.file_data ? (
                <img src={previewModal.report.file_data} alt={previewModal.report.caption} className="max-w-full max-h-96 mx-auto rounded-lg" />
              ) : (
                <div className="text-white">Preview not available</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalReports;