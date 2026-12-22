import * as React from "react";
import * as ReactDOM from "react-dom";
import { ErrorBoundary } from "react-error-boundary";
import * as Sentry from "@sentry/browser"; // Sentry error reporting
import AppCrash from "./ui/dialogs/AppCrash";
import PublicHomePage from "./ui/auth/PublicHomePage";
import AuthorizationManager from "./manager/AuthorizationManager";
import { ThemeOptions, ThemeProvider } from "@mui/material/styles";
import {UserTheme, getTheme} from "./ui/Themes";
import { SAGE_FRONTEND_SPLASH_DELAY, SAGE_SENTRY_DSN } from "../../common/src/Constants"; // constants
import { SnackbarProvider } from "notistack";
import SnackbarHandler from "./ui/components/SnackbarHandler";
import SageUI from "./ui/SageUI";
import { UserEntry } from "../../common/src/objects/APIEntries";
import MessageBox from "./ui/dialogs/MessageBox";
import MessageBoxQueue from "./ui/dialogs/MessageBoxQueue";
import i18n, { initLangs } from "./i18n"; // Internationalisation
import FirstTimeSetup from "./ui/auth/FirstTimeSetup/Main";
import { LocalisedButtons } from "./ui/LocalisedButtons";
import { WikiSupportInfo } from "../../common/src/objects/WikiSupportMap";
import { getWikiSupportInfo } from "./ui/components/WikiSelector";
import { Backdrop, CircularProgress, CssBaseline } from "@mui/material";
import { ProfileEntry } from "../../common/src/objects/APIEntries";
import WorkplaceSelector from "./ui/workspace/WorkspaceSelector";
import PreferenceDialog from "./ui/dialogs/preferences/PreferenceDialog";
import { PreferenceGroup } from "./ui/dialogs/preferences/Preference";
import DefaultPreferences from "./ui/dialogs/preferences/DefaultPreferences";
import AdminHome from "./ui/admin/AdminHome";
import PreferenceManager from "./manager/PreferenceManager";
import WorkspaceManager from "./manager/WorkspaceManager";
import { SagePatrol } from "./ui/workspace/patrol/SagePatrol";
import LinkHandler from "./LinkHandler";
import IntegrityManager from "./manager/IntegrityManager";

// Interfaces

/**
 *  The properties interface used by the {@link sage} component.
 **/
// eslint-disable-next-line @typescript-eslint/no-empty-interface
interface ISageProps {
    authManager: AuthorizationManager,
    currentUser: UserEntry,
    currentProfile: ProfileEntry,
    preferencesManager: PreferenceManager,
    wikiSupport: Record<string, WikiSupportInfo>,
    linkHandler: LinkHandler,
}

/**
 * The state interface used by the {@link sage} component.
 **/
interface ISageState {

    theme : ThemeOptions;
    activeWindow : JSX.Element;
    isFullPageLoaderOpen : boolean;
    isPreferencesDialogOpen : boolean;
    currentWorkspaceID? : string;

}

/**
 * The properties interface used by sage windows. This allows windows the opportunity to
 * grab properties from the main sage "app".
 * 
 * className
 * message (some dialogs only)
 **/
export interface ISageWindowProps {

    className? : string;
    message? : string;
    open? : boolean;
    onClose? : () => void;
    // eslint-disable-next-line no-unused-vars
    t? : (key : string, options?: Record<string,string>) => string;
    i18n?: typeof i18n

}

/**
 * The main sage class. This class represents the entire sage app as a
 * whole, and manages renders to the browser screen.
 **/
export default class Sage extends React.Component<ISageProps, ISageState> {

    static SG : Sage;

    public KeepSplashOpen = false;

    public queryParams : Record<string, string>;

    public authManager : AuthorizationManager;

    public MsgBoxQueue: MessageBoxQueue;

    public CurrentUser: UserEntry;

    public CurrentProfile: ProfileEntry;

    public PreferencesManager: PreferenceManager;

    public RenderablePreferences: PreferenceGroup[] = DefaultPreferences.getElegiblePreferences();

    public WikiSupport: Record<string, WikiSupportInfo>;

    public WorkspaceManager: WorkspaceManager;

    public LinkHandler: LinkHandler;

    // eslint-disable-next-line no-unused-vars
    public SetFullPageLoaderOpen: (setOpen : boolean) => void = (setOpen) => {
        this.setState({isFullPageLoaderOpen: setOpen});
    };

    // eslint-disable-next-line no-unused-vars
    public SetPreferencesOpen: (setOpen : boolean) => void = (setOpen) => {
        this.setState({isPreferencesDialogOpen: setOpen});
    };

    public async OpenAdminHome(): Promise<void> {
        // Opens where sage admins work
        const lB = LocalisedButtons();
        const { t } = i18n;
        if (await SageUI.showAlertBox(
            t("ui:admin.accessWarning.text"),
            t("ui:admin.accessWarning.title"),
            [lB.CANCEL, lB.OK],
        ) == lB.OK) {
            this.setState({activeWindow: <AdminHome />});
        }
    }


    private dead : boolean;

    static setSageGlobal(SG : Sage) : void {
        Sage.SG = SG;
    }

    constructor(props : ISageProps, context : unknown) {
        super(props, context);

        // Set Query Params
        this.queryParams = Object.fromEntries((new URLSearchParams(window.location.search)).entries());

        // Set currentuser on props
        this.CurrentUser = props.currentUser;

        // Set current profile on props
        this.CurrentProfile = props.currentProfile;

        // Set WikiSupport on props
        this.WikiSupport = props.wikiSupport;

        // Set authManager on props
        this.authManager = props.authManager;

        // Set preferencesManager on props
        this.PreferencesManager = props.preferencesManager;

        // The workspace manager is loaded when needed, so is created but not initialized
        this.WorkspaceManager = new WorkspaceManager();

        // Set linkHandler on props
        this.LinkHandler = props.linkHandler;

        // There can only be one sage.
        if (Sage.SG != null && !Sage.SG.dead) {
            console.error("Two sage instances cannot exist at the same time!");
            this.dead = true;
        } else if (Sage.SG != null) {
            console.error("Old but dead sage instance detected. That instance will be replaced.");
            Sage.setSageGlobal(this);
        } else {
            Sage.setSageGlobal(this);
        }

        // Set language based on user preferences, if not set defaults to the current lang (usually browser)
        i18n.changeLanguage(this.PreferencesManager.getPreference("general/locale", i18n.language));


        // Set the state.
        this.state = {
            theme: UserTheme(),
            activeWindow: this.determineFirstWindow() ,
            isFullPageLoaderOpen: false,
            isPreferencesDialogOpen: false,
        };

        
    }

    /**
     * Determines the first window that sage will show the user. If the user is already
     * authorized (a.k.a. they have logged in with their Wikipedia account), then they should
     * be automatically forwarded to the patrol screen.
     *
     * @returns The first window to show the user (a JSX Element).
     **/
    public determineFirstWindow() : JSX.Element {
        // Handle links that don't need login here

        // If not authorized, show the login window.
        if (this.CurrentUser == null) {
            return <PublicHomePage
                loginError={this.queryParams.error || (
                    this.LinkHandler.namespace != "") && "login:loginRequiredForLink"
                }
                loginErrorSeverity={this.LinkHandler.namespace == "" ? "error" : "info"}
            />;
        }

        if (this.CurrentUser.isSuspended) return <this.AccountSuspendedError />;

        // Check profile exists, or account is locked (i.e. not proven eligible)
        if (this.CurrentUser.isLocked || Object.keys(this.CurrentProfile).length === 0) return <FirstTimeSetup />;

        // Activate integrity protection here or issues will occur
        new IntegrityManager();

        // We're logged in, handle links
        if (this.LinkHandler.namespace == "workspace") {
            return <SagePatrol />;
        } else if (this.LinkHandler.namespace == "admin") {
            return <AdminHome />;
        } else {
            // If no workspace is selected, show the workspace selector
            return <WorkplaceSelector />;
        }
    }

    public AccountSuspendedError() : JSX.Element {
        return <PublicHomePage loginError="login:siteNotices.suspendedAccount" hideLoginButton={true} />;
    }

    public OpenWorkspace(workspaceID: string) : void {
        // Open the workspace, reloads the page
        this.LinkHandler.setURL("workspace", [workspaceID]);
        window.location.reload();
    }

    // Application components.

    /**
     * Renders the current active element.
     **/
    public render() : JSX.Element {
        // Loading screen will be removed after render (see below).

        // Inject the MUI theme into DOM.
        SageUI.injectTheme();

        // Create a new messagebox queue
        this.MsgBoxQueue = new MessageBoxQueue();

        // Show sage!
        return <ThemeProvider theme={getTheme(this.state.theme)}>
            <CssBaseline enableColorScheme />
            <SnackbarProvider maxSnack={3}>
                <SnackbarHandler/>
                {this.state.activeWindow}
                <MessageBox queue={this.MsgBoxQueue} />
                {this.CurrentUser && (
                    // Elements that only load when logged in
                    <PreferenceDialog open={this.state.isPreferencesDialogOpen} onClose={() => this.setState({isPreferencesDialogOpen: false})} />
                )}
                {/* Full page loader */}
                <Backdrop
                    sx={{ color: "#fff", zIndex: (theme) => theme.zIndex.drawer + 1 }}
                    open={this.state.isFullPageLoaderOpen}
                >
                    <CircularProgress color="inherit" />
                </Backdrop>
            </SnackbarProvider>
        </ThemeProvider>;
    }

}  

// Actual rendering bit (epic swag)
(async () => {
    if (!location.protocol.includes("http")) throw Error("Protocol must be http(s)! Aborting.");
    
    let sentryEnabled = false;
    // If enabled, start Sentry error reporting.
    // This is really crappy so this will be changed in future.
    switch (localStorage.getItem("sentryEnabled")) {
        case "true":
            Sentry.init({
                dsn: SAGE_SENTRY_DSN,
            });
            sentryEnabled = true;
            break;
        case "false":
            break;
        default:
            // Ask if the user wants to opt in to Sentry after the splash screen.
            setTimeout(async () => {
                const lB = LocalisedButtons();
                if(await SageUI.showAlertBox(i18n.t("ui:optInToSentry.text"), i18n.t("ui:optInToSentry.title"), [ lB.NO, lB.YES ]) === lB.YES) {
                    localStorage.setItem("sentryEnabled", "true");
                    location.reload();
                } else {
                    localStorage.setItem("sentryEnabled", "false");
                }
            }, 5000);
            break;
    }

    // Loader Authorisation Manager
    const loaderAuthManager = new AuthorizationManager();

    // Get the current user
    const CurrentUser = await loaderAuthManager.getUser();

    // If the user is logged in, add to sentry
    if (CurrentUser != null && sentryEnabled) Sentry.setUser({ 
        id: CurrentUser.userID,
        username: CurrentUser.username,
    });

    // TODO: From here, Promise.all() can be used to load all the required data.

    // Set the current profile - empty if not logged in
    const CurrentProfile = (CurrentUser == null ? {} as ProfileEntry : await loaderAuthManager.getProfile());

    // Load the wiki support info
    const WikiSupport = await getWikiSupportInfo();

    // Create the prefrences manager and load if user is logged in
    const prefMan = new PreferenceManager();
    if (CurrentUser != null) {
        // nts: Loading here may result in a bug if erroring during load 
        await prefMan.refreshPreferences();
    }

    // Wait for the current language to load
    await initLangs();

    const linkH = new LinkHandler().parseCurrentURL();

    // Render sage wrapped in an error handler
    ReactDOM.render(
        (   
            <ErrorBoundary FallbackComponent={(error)=><AppCrash message={error.error.message}></AppCrash>}>
                <Sage
                    authManager={loaderAuthManager}
                    currentUser={CurrentUser}
                    currentProfile={CurrentProfile}
                    preferencesManager={prefMan}
                    wikiSupport={WikiSupport}
                    linkHandler={linkH}
                />
            </ErrorBoundary>
        ),
        document.getElementById("app")
    );

    document.getElementById("loading")
        .addEventListener("transitionend", function () {
            this.parentElement.removeChild(this);
        });

    // Show the splash screen for a set amount of time.
    setTimeout(() => {
        const { KeepSplashOpen } = Sage.SG;
        if (!KeepSplashOpen) document.getElementById("loading").classList.remove("active");
    }, SAGE_FRONTEND_SPLASH_DELAY);
})();
