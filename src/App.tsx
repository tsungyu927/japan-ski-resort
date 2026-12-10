import React from 'react';
import { CHECKLIST_CONFIG, RESORTS, SITE_CONFIG, TRAILS_DATA } from './data';
import { useSkiGuideState } from './hooks/useSkiGuideState';
import { SkiMap } from './components/SkiMap';
import { ResortInspector } from './components/ResortInspector';
import { CompareView } from './components/CompareView';
import { ChecklistView } from './components/ChecklistView';
import { TrailMapLightbox } from './components/TrailMapLightbox';
import { MobileBottomNav, SubViewHeader } from './components/NavigationChrome';

export const App: React.FC = () => {
  const {
    activeView,
    setActiveView,
    activeResort,
    mapFilter,
    changeMapFilter,
    mapStyle,
    setMapStyle,
    sheetState,
    setSheetState,
    pkIds,
    togglePk,
    allChecklistItems,
    checklistDone,
    toggleChecklistItem,
    addCustomChecklistItem,
    removeCustomChecklistItem,
    resetChecklist,
    lightboxResort,
    setLightboxResort,
    flyRequest,
    trailFocusRequest,
    toastMsg,
    showToast,
    selectResort,
    inspectResortTrails,
    stepResort,
  } = useSkiGuideState({
    siteConfig: SITE_CONFIG,
    resorts: RESORTS,
    checklistConfig: CHECKLIST_CONFIG,
  });

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      {/* Bottom Toast Notification */}
      <div
        id="toast"
        className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-200 px-4 py-2.5 rounded-xl glass-dark border-safety/40 text-xs font-bold text-slate-100 flex items-center gap-2 ${
          toastMsg ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-safety" />
        <span>{toastMsg}</span>
      </div>

      <SubViewHeader
        siteConfig={SITE_CONFIG}
        activeView={activeView}
        onChangeView={setActiveView}
      />

      {/* VIEW 1: INTERACTIVE MAP + ADAPTIVE INSPECTOR */}
      <main
        id="view-map"
        className={`relative w-full h-[100dvh] flex-col md:flex-row overflow-hidden ${
          activeView === 'map' ? 'flex' : 'hidden'
        }`}
      >
        <SkiMap
          siteConfig={SITE_CONFIG}
          resorts={RESORTS}
          trailsData={TRAILS_DATA}
          activeResort={activeResort}
          activeView={activeView}
          mapFilter={mapFilter}
          mapStyle={mapStyle}
          sheetState={sheetState}
          flyRequest={flyRequest}
          trailFocusRequest={trailFocusRequest}
          onSelectResort={selectResort}
          onChangeView={setActiveView}
          onChangeFilter={changeMapFilter}
          onChangeMapStyle={setMapStyle}
          onNotify={showToast}
        />

        <ResortInspector
          resort={activeResort}
          isInPk={pkIds.includes(activeResort.id)}
          sheetState={sheetState}
          onChangeSheetState={setSheetState}
          onPrevResort={() => stepResort(-1)}
          onNextResort={() => stepResort(1)}
          onTogglePk={togglePk}
          onOpenLightbox={setLightboxResort}
          onInspectTrailsOnMap={inspectResortTrails}
        />
      </main>

      {/* VIEW 2: RESORT SPEC COMPARISON & PK */}
      {activeView === 'compare' && (
        <CompareView
          resorts={RESORTS}
          pkIds={pkIds}
          onTogglePk={togglePk}
          onLocateOnMap={(id) => selectResort(id, { fly: true, jumpToMap: true })}
        />
      )}

      {/* VIEW 3: PRE-TRIP & SNOWBOARDER CHECKLIST */}
      {activeView === 'checklist' && (
        <ChecklistView
          items={allChecklistItems}
          generalTips={CHECKLIST_CONFIG.generalTips}
          checklistDone={checklistDone}
          onToggleItem={toggleChecklistItem}
          onAddCustomItem={addCustomChecklistItem}
          onRemoveCustomItem={removeCustomChecklistItem}
          onResetChecklist={resetChecklist}
        />
      )}

      <MobileBottomNav activeView={activeView} onChangeView={setActiveView} />

      <TrailMapLightbox resort={lightboxResort} onClose={() => setLightboxResort(null)} />
    </div>
  );
};

export default App;
