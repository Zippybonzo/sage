import Sage from "../App";
import { hasPermission } from "../../../common/src/permissions";
import { findService } from "../kernel/registry";

export * from "../kernel/types";
export { api } from "../kernel/api";
export { createStore } from "../kernel/store";
export { replay } from "../kernel/replay";
export { activeExtensions, contributionsTo, findService, keyedContributionsTo, service } from "../kernel/registry";
export { default as Contained } from "../kernel/Slot";

export { default as i18n, languageList } from "../i18n";
export { default as SageUI } from "../ui/SageUI";
export { LocalisedButtons } from "../ui/LocalisedButtons";
export { UserTheme, bothModes } from "../ui/Themes";
export { default as PreferenceList, preferenceGroups, SaveStatus } from "../ui/dialogs/preferences/PreferenceList";
export { PreferenceType, RenderPreference } from "../ui/dialogs/preferences/Preference";
export type { CustomPreferenceProps, Preference, PreferenceGroup } from "../ui/dialogs/preferences/Preference";

export { default as AppHeader } from "../ui/components/AppHeader";
export { default as useNarrow } from "../ui/useNarrow";
export { default as WarningIcon } from "../ui/components/WarningIcon";
export { default as Panel } from "../ui/components/Panel";
export { default as SettingsLayout } from "../ui/components/SettingsLayout";
export { default as WikiSelector } from "../ui/components/WikiSelector";
export { default as ProfileEditor } from "../ui/components/profile/ProfileEditor";
export { default as ProfilePicture } from "../ui/components/profile/ProfilePicture";
export { default as UserChips } from "../ui/components/profile/UserChips";
export { default as WorkspaceIcon, PROJECTS, SYMBOLS } from "../ui/components/WorkspaceIcon";
export { default as Shape, ShapeLoader, shapeFor, SHAPES } from "../ui/components/Shape";
export type { ShapeName, ShapeTone } from "../ui/components/Shape";
export { default as GuideList } from "../ui/components/GuideList";
export { SageWordmarkPrimaryContrasted } from "../ui/components/SageLogo";

export const currentUser = () => Sage.SG.CurrentUser;
export const currentProfile = () => Sage.SG.CurrentProfile;
export const preferences = () => Sage.SG.PreferencesManager;
export const usePreferences = () => {
    Sage.SG.PreferencesManager.changes.useValue();
    return Sage.SG.PreferencesManager;
};
export const wikiSupport = () => Sage.SG.WikiSupport;
export const authManager = () => Sage.SG.authManager;
export const can = (permission: string): boolean => hasPermission(Sage.SG.CurrentUser?.permissions ?? [], permission);
export const urlParams = () => Sage.SG.LinkHandler.params;
export const applyTheme = (theme: Parameters<Sage["setTheme"]>[0]) => Sage.SG.setTheme(theme);
export const preferencesOpen = () => Sage.SG.preferencesOpen;
export const setLoading = (loading: boolean) => Sage.SG.SetFullPageLoaderOpen(loading);
export const navigate = (namespace: string, ...params: string[]) => Sage.SG.LinkHandler.setURL(namespace, params);

export const track = <T>(title: string, task: () => Promise<T>): Promise<T> => findService("jobs")?.track(title, task) ?? task();
