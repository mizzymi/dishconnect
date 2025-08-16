import { useUserPanel } from '../../hooks/useUserPanel';
import TabsBar from './TabsBar';
import RecipesGrid from './RecipesGrid';
import FriendsSection from './FriendsSection';
import s from './UserPanelPage.module.css';
import { useNavigate } from 'react-router-dom';

export default function UserPanelPage() {
    const {
        profile, myRecipes, saved, friends, incoming, backendBaseUrl,
        tab, setTab, loading,
        removeSaved, acceptReq, rejectReq, removeFriend, startChat,
        handleLogout, goProfile, openRecipe, editRecipe,
    } = useUserPanel();
    const navigate = useNavigate();
    const onOpenProfile = (id: string) => {
        navigate(`/u/${id}`);
    };

    if (loading) {
        return (
            <div className={s.loaderWrap}>
                <div className="loader" />
            </div>
        );
    }

    return (
        <div className={`${s.container} mainlist`}>
            <h2 className={s.heading}>Mi panel</h2>
            {profile && (
                <p className={s.sessionText}>
                    Sesión: <b>{profile.username}</b> ({profile.email})
                </p>
            )}

            <TabsBar
                active={tab}
                onChange={setTab}
                onViewPublic={goProfile}
                onLogout={handleLogout}
            />

            {tab === 'mine' && (
                <>
                    {myRecipes.length === 0 ? (
                        <p className={s.empty}>Todavía no has publicado recetas.</p>
                    ) : (
                        <RecipesGrid
                            recipes={myRecipes}
                            backendBaseUrl={backendBaseUrl}
                            variant="mine"
                            onOpen={openRecipe}
                            onEdit={editRecipe}
                        />
                    )}
                </>
            )}

            {tab === 'saved' && (
                <>
                    {saved.length === 0 ? (
                        <p className={s.empty}>No tienes recetas guardadas.</p>
                    ) : (
                        <RecipesGrid
                            recipes={saved}
                            backendBaseUrl={backendBaseUrl}
                            variant="saved"
                            onOpen={openRecipe}
                            onRemoveSaved={removeSaved}
                        />
                    )}
                </>
            )}

            {tab === 'friends' && (
                <FriendsSection
                    incoming={incoming}
                    friends={friends}
                    onAccept={acceptReq}
                    onReject={rejectReq}
                    onStartChat={startChat}
                    onRemove={removeFriend}
                     onOpenProfile={onOpenProfile}
                />
            )}
        </div>
    );
}
