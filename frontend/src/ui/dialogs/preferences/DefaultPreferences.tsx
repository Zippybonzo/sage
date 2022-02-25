// These are the default preferences built into Teyora for the preferences dialog.
import { Alert, AlertTitle } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { ProfileEntry } from "../../../../../backend/src/db/dbcollections/profile";
import Teyora from "../../../App";
import i18n from "../../../i18n";
import ProfileEditor from "../../components/profile/ProfileEditor";
import TeyoraUI from "../../TeyoraUI";
import SelectLangButtonAndDialog from "../SelectLangButtonAndDialog";
import { CustomPreferenceProps, PreferenceGroup, PreferenceType } from "./Preference";

export default class DefaultPreferences {
    static generalGroup() : PreferenceGroup {
        const t = i18n.t;
        return {
            groupId: "general",
            name: t("ui:preferences.general.name"),
            description: t("ui:preferences.general.description"),
            preferences: [
                {
                    id: "locale",
                    name: t("ui:preferences.general.locale.name"),
                    description: t("ui:preferences.general.locale.description"),
                    type: PreferenceType.CUSTOM,
                    default: i18n.language,
                    render: (crProps: CustomPreferenceProps) => {
                        return <SelectLangButtonAndDialog buttonColor="primary" onChange={async lang=>{
                            crProps.setValue(lang);
                            await TeyoraUI.showAlertBox(t("ui:preferences.general.locale.alert.message"), t("ui:preferences.general.locale.alert.title"));
                        }} />;
                    }
                }
            ]
        };
    }

    static apperanceGroup() : PreferenceGroup {
        const t = i18n.t;
        return {
            groupId: "apperance",
            name: t("ui:preferences.apperance.name"),
            description: t("ui:preferences.apperance.description"),
            preferences: [
                {
                    id: "theme",
                    name: t("ui:preferences.apperance.theme.name"),
                    description: t("ui:preferences.apperance.theme.description"),
                    type: PreferenceType.DROPDOWN,
                    default: "teyora", // Todo
                    options: [
                        {
                            id: "teyora",
                            label: t("ui:preferences.apperance.theme.teyora")
                        },
                        {
                            id: "monotone",
                            label: t("ui:preferences.apperance.theme.monotone")
                        },
                        {
                            id: "redwarning",
                            label: t("ui:preferences.apperance.theme.redwarning")
                        }
                    ]
                },

                {
                    id: "themeVariant",
                    name: t("ui:preferences.apperance.themeVariant.name"),
                    description: t("ui:preferences.apperance.themeVariant.description"),
                    type: PreferenceType.RADIO, 
                    default: "system", // Todo
                    options: [
                        {
                            id: "system",
                            label: t("ui:preferences.apperance.themeVariant.system")
                        },
                        {
                            id: "light",
                            label: t("ui:preferences.apperance.themeVariant.light")
                        },
                        {
                            id: "dark",
                            label: t("ui:preferences.apperance.themeVariant.dark")
                        }
                    ]
                }
            ]
        };
    }

    static profileGroup() : PreferenceGroup {
        const t = i18n.t;
        return {
            groupId: "profile",
            name: t("ui:preferences.profile.name"),
            description: t("ui:preferences.profile.description"),
            preferences: [
                {
                    id: "profile",
                    name: t("ui:preferences.profile.profile.name"),
                    description: t("ui:preferences.profile.profile.description"),
                    type: PreferenceType.CUSTOM,
                    default: "", // Todo
                    render: () => {
                        return <div>
                            <Alert severity="info" variant="outlined">
                                {t("ui:preferences.profile.profile.updateInfo")}
                            </Alert>
                            <ProfileEditor
                                user={Teyora.TY.CurrentUser}
                                profile={Teyora.TY.CurrentProfile}
                                onSave={async (profile: ProfileEntry) => {
                                    Teyora.TY.SetFullPageLoaderOpen(true);
                                    try {
                                        await Teyora.TY.authManager.updateProfile(profile.profile);
                                        Teyora.TY.SetFullPageLoaderOpen(false);
                                        await TeyoraUI.showAlertBox(t("ui:preferences.profile.profile.updateSuccess"), t("ui:preferences.profile.profile.updateSuccessTitle"));
                                    } catch (error) {
                                        Teyora.TY.SetFullPageLoaderOpen(false);
                                        TeyoraUI.showAlertBox(
                                            t("login:firstTimeSetup.profile.error.message"),
                                            t("login:firstTimeSetup.profile.error.title")
                                        );
                                        return;
                                    }
                                }}
                            />
                        </div>;
                    }
                }
            ]
        };
    }



    // Gets the preferences the user can see with their permissions
    static getElegiblePreferences() : PreferenceGroup[] {
        return [
            this.generalGroup(),
            this.apperanceGroup(),
            this.profileGroup()
        ];
    }
}