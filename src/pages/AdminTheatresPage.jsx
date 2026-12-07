import React, { useState, useEffect } from 'react';
import { theatreApi } from '../api/theatreApi';
import { screenApi } from '../api/screenApi';
import { unwrapList } from '../api/axiosInstances';
import { Modal } from '../components/Modal';
import { FormField, ModalActions, inputClass } from '../components/FormField';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Plus, Edit2, Tv, MapPin, Grid } from 'lucide-react';
import { toast } from 'react-toastify';

const theatreSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  address: z.string().min(5, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  facilitiesStr: z.string().optional(),
});

const screenSchema = z.object({
  name: z.string().min(1, 'Screen name required (e.g. Screen 1)'),
  screenType: z.string().optional(),
  totalSeats: z.coerce.number().min(10, 'Minimum 10 seats'),
});

const seatConfigSchema = z.object({
  rowsStr: z.string().min(1, 'Rows required (e.g. A,B,C,D,E)'),
  columnsPerRow: z.coerce.number().min(1).max(25),
  seatType: z.string(),
});

export const AdminTheatresPage = () => {
  const [theatres, setTheatres] = useState([]);
  const [screensMap, setScreensMap] = useState({});

  const [activeModal, setActiveModal] = useState(null); // 'theatre' | 'screen' | 'seats' | null
  const closeModal = () => setActiveModal(null);

  const [selectedTheatre, setSelectedTheatre] = useState(null);
  const [selectedScreen, setSelectedScreen] = useState(null);
  const [editingTheatre, setEditingTheatre] = useState(null);

  const {
    register: registerTheatre,
    handleSubmit: handleTheatreSubmit,
    reset: resetTheatre,
    formState: { errors: theatreErrors },
  } = useForm({
    resolver: zodResolver(theatreSchema),
  });

  const {
    register: registerScreen,
    handleSubmit: handleScreenSubmit,
    reset: resetScreen,
  } = useForm({
    resolver: zodResolver(screenSchema),
    defaultValues: {
      name: 'Screen 1',
      screenType: 'NORMAL',
      totalSeats: 100,
    },
  });

  const {
    register: registerSeats,
    handleSubmit: handleSeatsSubmit,
    reset: resetSeats,
  } = useForm({
    resolver: zodResolver(seatConfigSchema),
    defaultValues: {
      rowsStr: 'A, B, C, D, E, F, G, H, I, J',
      columnsPerRow: 10,
      seatType: 'NORMAL',
    },
  });

  const fetchTheatres = async () => {
    try {
      const list = unwrapList(await theatreApi.getTheatres());
      setTheatres(list);

      const entries = await Promise.all(
        list.map(async (t) => {
          try {
            return [t.id, unwrapList(await theatreApi.getTheatreScreens(t.id))];
          } catch {
            return [t.id, []];
          }
        })
      );
      setScreensMap(Object.fromEntries(entries));
    } catch {
      toast.error('Failed to fetch theatres');
    }
  };

  useEffect(() => {
    fetchTheatres();
  }, []);

  const handleOpenAddTheatre = () => {
    setEditingTheatre(null);
    resetTheatre({ name: '', address: '', city: '', facilitiesStr: '' });
    setActiveModal('theatre');
  };

  const handleOpenEditTheatre = (t) => {
    setEditingTheatre(t);
    resetTheatre({
      name: t.name,
      address: t.address,
      city: t.city,
      facilitiesStr: t.facilities ? t.facilities.join(', ') : '',
    });
    setActiveModal('theatre');
  };

  const handleOpenAddScreen = (t) => {
    setSelectedTheatre(t);
    resetScreen();
    setActiveModal('screen');
  };

  const handleOpenConfigureSeats = (sc) => {
    setSelectedScreen(sc);
    resetSeats();
    setActiveModal('seats');
  };

  const onTheatreSubmit = async (data) => {
    try {
      const facilities = data.facilitiesStr
        ? data.facilitiesStr.split(',').map((s) => s.trim())
        : ['Dolby Atmos', 'Parking'];

      if (editingTheatre) {
        await theatreApi.updateTheatre(editingTheatre.id, { ...data, facilities });
        toast.success('Theatre updated successfully!');
      } else {
        await theatreApi.createTheatre({ ...data, facilities });
        toast.success('Theatre created successfully!');
      }
      closeModal();
      fetchTheatres();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onScreenSubmit = async (data) => {
    try {
      await theatreApi.addScreenToTheatre(selectedTheatre.id, data);
      toast.success(`Screen "${data.name}" added to ${selectedTheatre.name}!`);
      closeModal();
      fetchTheatres();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onSeatsSubmit = async (data) => {
    try {
      const rows = data.rowsStr.split(',').map((r) => r.trim().toUpperCase()).filter(Boolean);
      await screenApi.addSeatsToScreen(selectedScreen.id, {
        rows,
        columnsPerRow: Number(data.columnsPerRow),
        seatType: data.seatType,
      });
      toast.success(`Created ${rows.length * data.columnsPerRow} seats for ${selectedScreen.name}!`);
      closeModal();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleStatus = async (t) => {
    const newStatus = t.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await theatreApi.updateTheatreStatus(t.id, newStatus);
      toast.success(`Status set to ${newStatus}`);
      fetchTheatres();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center">
            <Building2 className="w-8 h-8 text-amber-400 mr-3" /> Admin — Theatres, Screens & Seats
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Create multiplexes, add screens, and configure seat layouts
          </p>
        </div>

        <button
          onClick={handleOpenAddTheatre}
          className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs rounded-xl shadow-lg flex items-center space-x-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Theatre</span>
        </button>
      </div>

      {/* Theatres List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {theatres.map((t) => {
          const screens = screensMap[t.id] || [];
          return (
            <div key={t.id} className="bg-[#121824] p-6 rounded-3xl border border-slate-800 shadow-xl space-y-4 flex flex-col justify-between">
              
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-bold text-white">{t.name}</h3>
                  <button
                    onClick={() => handleToggleStatus(t)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                      t.status === 'ACTIVE'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-500 border-slate-700'
                    }`}
                  >
                    {t.status || 'ACTIVE'}
                  </button>
                </div>

                <p className="text-xs text-slate-400 flex items-center">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-red-500 shrink-0" />
                  {t.address} ({t.city})
                </p>

                {/* Screens Breakdown */}
                <div className="border-t border-slate-800/80 pt-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span className="flex items-center">
                      <Tv className="w-3.5 h-3.5 mr-1.5 text-amber-400" /> Screens ({screens.length})
                    </span>
                    <button
                      onClick={() => handleOpenAddScreen(t)}
                      className="text-[11px] text-amber-400 hover:underline font-bold"
                    >
                      + Add Screen
                    </button>
                  </div>

                  {screens.length === 0 ? (
                    <p className="text-[11px] text-slate-500 italic">No screens added yet.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {screens.map((sc) => (
                        <div key={sc.id} className="flex items-center justify-between bg-slate-900 p-2 rounded-xl text-xs border border-slate-800">
                          <div>
                            <span className="font-bold text-white">{sc.name}</span>
                            <span className="text-[10px] text-slate-400 block">{sc.totalSeats || 100} Seats</span>
                          </div>

                          <button
                            onClick={() => handleOpenConfigureSeats(sc)}
                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold rounded-lg border border-slate-700 flex items-center space-x-1"
                            title="Configure Seat Matrix (POST /api/screens/{id}/seats)"
                          >
                            <Grid className="w-3 h-3" />
                            <span>Add Seats</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-end space-x-2">
                <button
                  onClick={() => handleOpenEditTheatre(t)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Theatre Modal */}
      <Modal
        isOpen={activeModal === 'theatre'}
        onClose={closeModal}
        title={editingTheatre ? 'Edit Theatre' : 'Add New Theatre'}
      >
        <form onSubmit={handleTheatreSubmit(onTheatreSubmit)} className="space-y-4">
          <FormField label="Theatre Name" error={theatreErrors.name?.message}>
            <input {...registerTheatre('name')} placeholder="e.g. PVR Cinemas" className={inputClass('amber')} />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="City">
              <input {...registerTheatre('city')} placeholder="Surat" className={inputClass('amber')} />
            </FormField>
            <FormField label="Facilities (Comma Separated)">
              <input {...registerTheatre('facilitiesStr')} placeholder="Dolby Atmos, Parking, Recliner" className={inputClass('amber')} />
            </FormField>
          </div>

          <FormField label="Address">
            <textarea rows={2} {...registerTheatre('address')} placeholder="CG Road, Surat, Gujarat" className={inputClass('amber')} />
          </FormField>

          <ModalActions
            onCancel={closeModal}
            submitLabel="Save Theatre"
            submitClassName="bg-amber-500 hover:bg-amber-400 text-black font-extrabold"
          />
        </form>
      </Modal>

      {/* Screen Modal */}
      <Modal
        isOpen={activeModal === 'screen'}
        onClose={closeModal}
        title={`Add Screen to ${selectedTheatre?.name || 'Theatre'}`}
      >
        <form onSubmit={handleScreenSubmit(onScreenSubmit)} className="space-y-4">
          <FormField label="Screen Name">
            <input {...registerScreen('name')} placeholder="Screen 1" className={inputClass('amber')} />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Screen Type">
              <input {...registerScreen('screenType')} placeholder="NORMAL / PREMIUM" className={inputClass('amber')} />
            </FormField>
            <FormField label="Total Capacity Seats">
              <input type="number" {...registerScreen('totalSeats')} className={inputClass('amber')} />
            </FormField>
          </div>

          <ModalActions
            onCancel={closeModal}
            submitLabel="Create Screen"
            submitClassName="bg-amber-500 hover:bg-amber-400 text-black font-extrabold"
          />
        </form>
      </Modal>

      {/* Seat Layout Configuration Modal */}
      <Modal
        isOpen={activeModal === 'seats'}
        onClose={closeModal}
        title={`Configure Seats for ${selectedScreen?.name || 'Screen'}`}
      >
        <form onSubmit={handleSeatsSubmit(onSeatsSubmit)} className="space-y-4">
          <FormField label="Auditorium Rows (Comma Separated)">
            <input
              {...registerSeats('rowsStr')}
              placeholder="A, B, C, D, E, F, G, H, I, J"
              className={`${inputClass('amber')} font-mono`}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Columns Per Row">
              <input type="number" {...registerSeats('columnsPerRow')} className={inputClass('amber')} />
            </FormField>
            <FormField label="Seat Type">
              <select {...registerSeats('seatType')} className={inputClass('amber')}>
                <option value="NORMAL">NORMAL</option>
                <option value="PREMIUM">PREMIUM</option>
              </select>
            </FormField>
          </div>

          <ModalActions
            onCancel={closeModal}
            submitLabel="Generate Seats Matrix"
            submitClassName="bg-amber-500 hover:bg-amber-400 text-black font-extrabold"
          />
        </form>
      </Modal>

    </div>
  );
};
