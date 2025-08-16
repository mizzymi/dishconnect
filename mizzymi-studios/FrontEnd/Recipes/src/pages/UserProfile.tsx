import { useParams } from 'react-router-dom';
import { usePublicProfile } from '../hooks/usePublicProfile';
import styles from './UserProfile.module.css';
import { ProfileHeader, SharePopover, CountersBar, ProfileTabs, FriendsGrid, RecipesGrid } from '../components';

export default function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const {
    user, recipes, liked, friends, shareFriends,
    loading, loadingLikes, loadingFriends, loadingMyFriends,
    tab, setTab, showShareMenu, setShowShareMenu,
    sharingBusy, sendingId,
    backendBaseUrl,
    copyProfileLink, sendShareToFriend, openRecipe, openUser,
  } = usePublicProfile(id);

  if (loading) return <div className="loader" />;
  if (!user) return <p className="text-error">Usuario no encontrado</p>;

  return (
    <div className={`${styles.container} mainlist`}>
      <div className={styles.sticky}>
        <div className={styles.card}>
          <ProfileHeader
            userId={user._id}
            username={user.username}
            onToggleShare={() => setShowShareMenu(v => !v)}
            showShare={showShareMenu}
          >
            {showShareMenu && (
              <SharePopover
                username={user.username}
                userId={user._id}
                friends={shareFriends}
                loading={loadingMyFriends}
                onClose={() => setShowShareMenu(false)}
                onCopyLink={() => copyProfileLink(user._id)}
                onSendTo={(fid) => sendShareToFriend(fid, user)}
                busy={sharingBusy}
                sendingId={sendingId}
              />
            )}
          </ProfileHeader>

          <CountersBar
            recipesCount={recipes.length}
            likesCount={liked.length}
            friendsCount={friends.length}
            loadingLikes={loadingLikes}
            loadingFriends={loadingFriends}
          />
        </div>

        <ProfileTabs active={tab} onChange={setTab} />
      </div>

      {tab === 'recipes' && (
        <>
          {recipes.length === 0 ? (
            <p className={styles.muted}>Este usuario aún no ha publicado recetas.</p>
          ) : (
            <RecipesGrid
              recipes={recipes}
              backendBaseUrl={backendBaseUrl}
              variant="saved"      /* usamos layout simple Ver; sin Editar ni Quitar */
              onOpen={openRecipe}
            />
          )}
        </>
      )}

      {tab === 'likes' && (
        <>
          {loadingLikes ? (
            <div className="loader" />
          ) : liked.length === 0 ? (
            <p className={styles.muted}>Este usuario aún no ha recomendado ninguna receta.</p>
          ) : (
            <RecipesGrid
              recipes={liked}
              backendBaseUrl={backendBaseUrl}
              variant="saved"
              onOpen={openRecipe}
            />
          )}
        </>
      )}

      {tab === 'friends' && (
        <FriendsGrid
          friends={friends}
          loading={loadingFriends}
          onOpenUser={openUser}
          onStartChat={(fid) => {
            (async () => {
              try {
                const { data: conv } = await (await import('../api/axios')).default.post(`/chats/with/${fid}`);
                openUser(`chat/${conv._id}`);
              } catch{

              }
            })();
          }}
        />
      )}
    </div>
  );
}
