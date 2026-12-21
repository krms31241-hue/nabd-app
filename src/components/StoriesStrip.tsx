import { Plus } from 'lucide-react';
import type { Creator, StoryItem, UserProfile } from '../types/social';
import { Avatar } from './Avatar';

interface StoriesStripProps {
  stories: StoryItem[];
  creators: Creator[];
  currentUser?: UserProfile;
  onSelectStory: (storyId: string) => void;
  onAddStory?: () => void;
  compact?: boolean;
}

export function StoriesStrip({
  stories,
  creators,
  currentUser,
  onSelectStory,
  onAddStory,
  compact = false,
}: StoriesStripProps) {
  const personMap = new Map<string, Creator | UserProfile>([
    ...(currentUser ? [[currentUser.id, currentUser] as const] : []),
    ...creators.map((c) => [c.id, c] as const),
  ]);

  return (
    <section aria-label="القصص واللحظات الحية" className="w-full overflow-x-auto pb-1">
      <div className={compact ? 'flex items-center gap-2.5' : 'flex items-center gap-2.5'}>
        {onAddStory && currentUser && (
          <button
            type="button"
            onClick={onAddStory}
            className="group flex shrink-0 flex-col items-center gap-1 rounded-xl py-1 focus-visible:outline-2 focus-visible:outline-[#FF2D55]"
          >
            <span className="relative flex rounded-full border border-dashed border-[#FF2D55]/60 bg-[#14161D] p-[3px] transition-transform group-hover:scale-105">
              <Avatar
                name={currentUser.name}
                monogram={currentUser.avatarMonogram}
                avatarUrl={currentUser.avatarUrl}
                accent={currentUser.avatarAccent}
                size="md"
              />
              <span className="absolute -bottom-0.5 -left-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF2D55] text-white ring-2 ring-[#0B0C10]">
                <Plus className="h-3 w-3 stroke-[2.5]" />
              </span>
            </span>
            <span className="max-w-[56px] truncate text-[11px] font-semibold text-white">
              قصتك
            </span>
          </button>
        )}

        {stories.map((story) => {
          const creator = personMap.get(story.creatorId);
          if (!creator) return null;
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => onSelectStory(story.id)}
              className="group flex shrink-0 flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-[#FF2D55] rounded-xl py-1"
            >
              <span
                className={`rounded-full p-[2px] transition-transform group-hover:scale-105 ${
                  story.isViewed
                    ? 'bg-white/15'
                    : 'bg-gradient-to-tr from-[#FF2D55] to-amber-400'
                }`}
              >
                <span className="block rounded-full bg-[#0B0C10] p-[2px]">
                  <Avatar
                    name={creator.name}
                    monogram={creator.avatarMonogram}
                    avatarUrl={creator.avatarUrl}
                    accent={creator.avatarAccent}
                    size="md"
                  />
                </span>
              </span>
              <span className="max-w-[54px] truncate text-[11px] font-medium text-slate-300 group-hover:text-white">
                {creator.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
