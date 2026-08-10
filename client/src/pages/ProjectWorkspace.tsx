import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { useTranslation } from 'react-i18next';
import TranslateBlock from '../components/TranslateBlock';
import toast from 'react-hot-toast';


const ProjectWorkspace: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const [project, setProject] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const { t } = useTranslation();
  
  const [sihChecklist, setSihChecklist] = useState({
    problemClarity: false,
    prototypeStatus: false,
    presentation: false,
    eligibility: false
  });
  
  // Chat state
  const [chatMessage, setChatMessage] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Kanban state
  const [columns, setColumns] = useState<any>({
    TODO: [], IN_PROGRESS: [], REVIEW: [], DONE: []
  });

  useEffect(() => {
    const fetchWorkspace = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/projects/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProject(res.data);
        if (res.data.sihChecklist) {
          setSihChecklist(res.data.sihChecklist);
        }
        setMessages(res.data.messages || []);
        
        // Group kanban tasks
        const cols = { TODO: [], IN_PROGRESS: [], REVIEW: [], DONE: [] };
        res.data.kanbanTasks?.forEach((task: any) => {
          (cols as any)[task.status].push(task);
        });
        setColumns(cols);

      } catch (error) {
        console.error('Error fetching project workspace', error);
      }
    };
    fetchWorkspace();
  }, [id, token]);

  useEffect(() => {
    if (socket && id) {
      socket.emit('join', `project_${id}`);

      socket.on('chat_message', (msg) => {
        setMessages(prev => [...prev, msg]);
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      });

      socket.on('kanban_update', (newCols) => {
        setColumns(newCols);
      });

      return () => {
        socket.off('chat_message');
        socket.off('kanban_update');
      };
    }
  }, [socket, id]);

  const handleSendMessage = () => {
    if (!chatMessage.trim() || !user) return;
    socket?.emit('send_message', {
      projectId: id,
      senderId: user.id,
      content: chatMessage
    });
    setChatMessage('');
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const { source, destination } = result;

    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceCol = [...columns[source.droppableId]];
    const destCol = source.droppableId === destination.droppableId ? sourceCol : [...columns[destination.droppableId]];
    
    const [removed] = sourceCol.splice(source.index, 1);
    removed.status = destination.droppableId;
    destCol.splice(destination.index, 0, removed);

    const newCols = { ...columns, [source.droppableId]: sourceCol };
    if (source.droppableId !== destination.droppableId) {
      newCols[destination.droppableId] = destCol;
    }

    setColumns(newCols);
    if (socket) socket.emit('kanban_update', { projectId: id, tasks: newCols });
  };

  const handleChecklistUpdate = async (field: string, checked: boolean) => {
    const updated = { ...sihChecklist, [field as keyof typeof sihChecklist]: checked };
    setSihChecklist(updated);
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/projects/${id}/sih-checklist`, updated, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Checklist updated');
    } catch (err) {
      toast.error('Failed to update checklist. Make sure you are the mentor.');
      setSihChecklist(sihChecklist); // revert
    }
  };

  if (!project) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          <TranslateBlock text={project.problem.title} />
        </h1>
        <div className="flex space-x-6 mt-4">
          {['overview', 'chat', 'kanban', 'milestones', 'files'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`pb-2 text-sm font-medium border-b-2 ${activeTab === tab ? 'border-purple-500 text-purple-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-900 p-6">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="max-w-4xl space-y-6">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-medium mb-4">{t('problems.viewDetails')}</h2>
              <p className="text-gray-600 dark:text-gray-300 mb-2"><strong>Lead:</strong> {project.application?.proposer?.email}</p>
              <p className="text-gray-600 dark:text-gray-300 mb-2"><strong>Mentor:</strong> {project.mentor?.email || 'Unassigned'}</p>
              <p className="text-gray-600 dark:text-gray-300"><strong>Status:</strong> {project.status}</p>
              {project.problem?.nationalPrograms && project.problem.nationalPrograms.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <strong className="text-gray-700 dark:text-gray-300 block mb-2">National Program Alignment:</strong>
                  <div className="flex gap-2 flex-wrap">
                    {project.problem.nationalPrograms.map((prog: any) => (
                      <span key={prog.id} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        {prog.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {project.problem?.nationalPrograms?.some((p: any) => p.name === 'Smart India Hackathon (SIH)') && (
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-2">SIH Readiness Checklist</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Mentors: Use this checklist to track the team's readiness for submission to the actual Smart India Hackathon process.
                </p>
                <div className="space-y-3">
                  {[
                    { key: 'problemClarity', label: 'Problem Statement Clarity & Scope Definition' },
                    { key: 'prototypeStatus', label: 'Working Prototype / MVP Status' },
                    { key: 'presentation', label: 'Presentation & Pitch Deck Readiness' },
                    { key: 'eligibility', label: 'Team Eligibility Criteria Verified' }
                  ].map((item) => (
                    <div key={item.key} className="flex items-start">
                      <div className="flex h-5 items-center">
                        <input
                          id={item.key}
                          type="checkbox"
                          checked={sihChecklist[item.key as keyof typeof sihChecklist]}
                          onChange={(e) => handleChecklistUpdate(item.key, e.target.checked)}
                          disabled={user?.role !== 'MENTOR'}
                          className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 disabled:opacity-50"
                        />
                      </div>
                      <div className="ml-3 text-sm">
                        <label htmlFor={item.key} className="font-medium text-gray-700 dark:text-gray-300">
                          {item.label}
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">External Resources</h4>
                  <ul className="text-sm space-y-1 text-purple-600 dark:text-purple-400">
                    <li><a href="https://sih.gov.in" target="_blank" rel="noreferrer" className="hover:underline">Official SIH Portal (Aligned Pre-screening)</a></li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2">* Note: This platform prepares you for SIH but is not the official submission portal.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CHAT TAB */}
        {activeTab === 'chat' && (
          <div className="flex flex-col h-full max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs md:max-w-md px-4 py-2 rounded-lg ${msg.senderId === user?.id ? 'bg-purple-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'}`}>
                    <p className="text-xs opacity-75 mb-1">{msg.sender?.email}</p>
                    <p className="text-sm">{msg.content}</p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <form onSubmit={handleSendMessage} className="flex space-x-4">
                <input type="text" value={chatMessage} onChange={e => setChatMessage(e.target.value)} className="flex-1 rounded-md border-gray-300 shadow-sm px-4 py-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="Type a message..." />
                <button type="submit" className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700">Send</button>
              </form>
            </div>
          </div>
        )}

        {/* KANBAN TAB */}
        {activeTab === 'kanban' && (
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex space-x-6 h-full overflow-x-auto pb-4">
              {Object.entries(columns).map(([colId, tasks]: [string, any]) => (
                <div key={colId} className="flex-shrink-0 w-80 bg-gray-100 dark:bg-gray-800 rounded-lg flex flex-col">
                  <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-gray-700 dark:text-gray-300">{colId.replace('_', ' ')}</h3>
                  </div>
                  <Droppable droppableId={colId}>
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.droppableProps} className="flex-1 p-3 overflow-y-auto space-y-3 min-h-[200px]">
                        {tasks.map((task: any, index: number) => (
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided) => (
                              <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className="bg-white dark:bg-gray-700 p-3 rounded shadow-sm border border-gray-200 dark:border-gray-600">
                                <p className="text-sm font-medium dark:text-white">{task.title}</p>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </DragDropContext>
        )}

        {/* MILESTONES TAB */}
        {activeTab === 'milestones' && (
          <div className="max-w-4xl mx-auto space-y-4">
             {project.milestones?.length === 0 ? (
               <p className="text-gray-500">{t('workspace.noMilestones')}</p>
             ) : (
               project.milestones?.map((m: any) => (
                 <div key={m.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm flex justify-between items-center">
                   <div>
                     <h4 className="font-medium dark:text-white">
                       <TranslateBlock text={m.title} />
                     </h4>
                     <p className="text-sm text-gray-500">Target: {new Date(m.targetDate).toLocaleDateString()}</p>
                   </div>
                   <input type="checkbox" checked={m.isCompleted} readOnly className="h-5 w-5 text-purple-600 rounded" />
                 </div>
               ))
             )}
          </div>
        )}

        {/* FILES TAB */}
        {activeTab === 'files' && (
          <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium mb-4">Project Files</h3>
            <div className="space-y-4">
              {project.fileAttachments?.map((f: any) => (
                <div key={f.id} className="flex justify-between items-center p-3 border border-gray-200 dark:border-gray-700 rounded">
                  <span className="text-sm font-medium dark:text-white">{f.fileName}</span>
                  <a href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${f.fileUrl}`} target="_blank" rel="noreferrer" className="text-purple-600 hover:underline text-sm">Download</a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectWorkspace;
