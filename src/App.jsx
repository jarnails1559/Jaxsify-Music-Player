import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play, Pause, SkipForward, SkipBack,
  Volume2, VolumeX, Volume1, Search, ArrowLeft,
  Loader, Music2, X, ListMusic, User,
  Calendar, Clock, ChevronRight, Users, Globe,
  Disc, Music, BadgeCheck, Hash, Shuffle, Mic2,
  TrendingUp, Library
} from 'lucide-react';

const GLOBAL_SEARCH_API = 'https://saavn.sumit.co/api/search?query=';
const SONG_SEARCH_API = 'https://saavn.sumit.co/api/search/songs?query=';
const SONG_API = 'https://saavn.sumit.co/api/songs/';
const ARTIST_API = 'https://saavn.sumit.co/api/artists/';
const ARTIST_ALBUMS_API = 'https://saavn.sumit.co/api/artists/';
const ALBUM_API = 'https://saavn.sumit.co/api/albums?id=';

function formatTime(seconds) {
  if (isNaN(seconds) || seconds === 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function formatTotalDuration(seconds) {
  if (isNaN(seconds) || seconds === 0) return '';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs} hr ${mins} min`;
  return `${mins} min`;
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function formatCount(n) {
  if (!n) return '';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

function getImageUrl(images) {
  if (!images || images.length === 0) return '';
  return images[images.length - 1].url || '';
}

function buildTrackFromSongData(songData) {
  const downloadUrls = songData.downloadUrl || [];
  const streamUrl = downloadUrls.length > 0
    ? downloadUrls[downloadUrls.length - 1].url
    : null;
  const coverUrl = getImageUrl(songData.image);
  const artist = songData.artists?.primary?.[0];
  const artistName = artist?.name || 'Unknown Artist';
  const artistId = artist?.id || null;

  return {
    id: songData.id,
    title: songData.name,
    artist: artistName,
    artistId,
    album: songData.album?.name || '',
    albumId: songData.album?.id || null,
    coverUrl,
    streamUrl,
    duration: songData.duration || 0,
    year: songData.year || '',
  };
}

function getAllArtistNames(artists) {
  if (!artists) return '';
  const primary = artists.primary || [];
  const featured = artists.featured || [];
  const all = [...primary, ...featured];
  return all.map(a => a.name).filter(Boolean).join(', ');
}

// ----- Jaxsify brand mark -----
// A monogram "X" whose second arm is broken into equalizer segments — the
// signature of the Jaxsify identity. Duotone violet → indigo → cyan.
function JaxsifyMark({ size = 32 }) {
  const gid = 'jx-mark-grad';
  return (
    <svg width={size} height={size} viewBox="0 0 31 31" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="5" y1="5" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a78bfa" />
          <stop offset="0.5" stopColor="#818cf8" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${gid})`} strokeWidth="4.1" strokeLinecap="round">
        {/* solid arm */}
        <path d="M7.5 7.5 L23.5 23.5" />
        {/* segmented "equalizer" arm */}
        <path d="M23.5 7.5 L19.6 11.4" />
        <path d="M17.3 13.7 L13.7 17.3" />
        <path d="M11.4 19.6 L7.5 23.5" />
      </g>
    </svg>
  );
}

export default function App() {
  const [viewHistory, setViewHistory] = useState(['search']);
  const [currentView, setCurrentView] = useState('search');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeSearchTab, setActiveSearchTab] = useState('all');

  // Global search results
  const [globalResults, setGlobalResults] = useState(null);
  const [topQueryResults, setTopQueryResults] = useState([]);
  const [songResults, setSongResults] = useState([]);
  const [albumResults, setAlbumResults] = useState([]);
  const [artistResults, setArtistResults] = useState([]);
  const [playlistResults, setPlaylistResults] = useState([]);

  // Song-specific search (for playing)
  const [songSearchResults, setSongSearchResults] = useState([]);
  const [isLoadingSongSearch, setIsLoadingSongSearch] = useState(false);

  // Player state
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingTrack, setIsLoadingTrack] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [isDragging, setIsDragging] = useState(false);

  // Artist page state
  const [artistPageData, setArtistPageData] = useState(null);
  const [artistPageAlbums, setArtistPageAlbums] = useState([]);
  const [artistPageTopSongs, setArtistPageTopSongs] = useState([]);
  const [artistPageSingles, setArtistPageSingles] = useState([]);
  const [artistPageSimilar, setArtistPageSimilar] = useState([]);
  const [isLoadingArtistPage, setIsLoadingArtistPage] = useState(false);
  const [artistShowAllSongs, setArtistShowAllSongs] = useState(false);
  const [artistShowAllAlbums, setArtistShowAllAlbums] = useState(false);
  const [artistShowAllSingles, setArtistShowAllSingles] = useState(false);

  // Album page state
  const [albumPageData, setAlbumPageData] = useState(null);
  const [albumPageSongs, setAlbumPageSongs] = useState([]);
  const [isLoadingAlbumPage, setIsLoadingAlbumPage] = useState(false);

  // Player artist section
  const [artistData, setArtistData] = useState(null);
  const [artistTopSongs, setArtistTopSongs] = useState([]);
  const [isLoadingArtist, setIsLoadingArtist] = useState(false);
  const [showArtistSongs, setShowArtistSongs] = useState(false);

  const audioRef = useRef(null);
  const progressRef = useRef(null);
  const searchInputRef = useRef(null);

  const hasAnyResults = hasSearched && globalResults !== null;

  const SEARCH_TABS = [
    { id: 'all', label: 'All' },
    { id: 'songs', label: 'Songs' },
    { id: 'albums', label: 'Albums' },
    { id: 'artists', label: 'Artists' },
    { id: 'playlists', label: 'Playlists' },
  ];

  // ----- Navigation -----
  const navigateTo = useCallback((view) => {
    setViewHistory(prev => [...prev, view]);
    setCurrentView(view);
  }, []);

  const goBack = useCallback(() => {
    setViewHistory(prev => {
      if (prev.length <= 1) return prev;
      const newHistory = prev.slice(0, -1);
      setCurrentView(newHistory[newHistory.length - 1]);
      return newHistory;
    });
  }, []);

  // ----- Global Search -----
  const performGlobalSearch = useCallback(async (query) => {
    if (!query.trim()) {
      setGlobalResults(null);
      setTopQueryResults([]);
      setSongResults([]);
      setAlbumResults([]);
      setArtistResults([]);
      setPlaylistResults([]);
      setHasSearched(false);
      return;
    }
    setIsSearching(true);
    setHasSearched(true);
    try {
      const res = await fetch(`${GLOBAL_SEARCH_API}${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success && data.data) {
        setGlobalResults(data.data);
        setTopQueryResults(data.data.topQuery?.results || []);
        setSongResults(data.data.songs?.results || []);
        setAlbumResults(data.data.albums?.results || []);
        setArtistResults(data.data.artists?.results || []);
        setPlaylistResults(data.data.playlists?.results || []);
      } else {
        setGlobalResults(null);
        setTopQueryResults([]);
        setSongResults([]);
        setAlbumResults([]);
        setArtistResults([]);
        setPlaylistResults([]);
      }
    } catch (err) {
      console.error('Global search error:', err);
      setGlobalResults(null);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const debouncedSearch = useCallback(
    debounce((q) => performGlobalSearch(q), 400),
    [performGlobalSearch]
  );

  const handleSearchInput = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    debouncedSearch(val);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setGlobalResults(null);
    setTopQueryResults([]);
    setSongResults([]);
    setAlbumResults([]);
    setArtistResults([]);
    setPlaylistResults([]);
    setHasSearched(false);
    setActiveSearchTab('all');
    searchInputRef.current?.focus();
  };

  // Check if we have any results at all
  const hasNoResults =
    hasSearched &&
    !isSearching &&
    topQueryResults.length === 0 &&
    songResults.length === 0 &&
    albumResults.length === 0 &&
    artistResults.length === 0 &&
    playlistResults.length === 0;

  const totalResults =
    topQueryResults.length + songResults.length +
    albumResults.length + artistResults.length +
    playlistResults.length;

  // ----- Fetch Album Page Data -----
  const openAlbumPage = useCallback(async (albumId) => {
    if (!albumId) return;
    setIsLoadingAlbumPage(true);
    setAlbumPageData(null);
    setAlbumPageSongs([]);
    navigateTo('album');

    try {
      const res = await fetch(`${ALBUM_API}${albumId}`);
      const data = await res.json();
      if (data.success && data.data) {
        const d = data.data;
        setAlbumPageData({
          id: d.id,
          name: d.name,
          description: d.description || '',
          year: d.year,
          type: d.type,
          playCount: d.playCount,
          language: d.language,
          explicitContent: d.explicitContent,
          songCount: d.songCount,
          url: d.url,
          image: getImageUrl(d.image),
          artists: d.artists || {},
          primaryArtists: d.artists?.primary || [],
        });
        setAlbumPageSongs(d.songs || []);
      }
    } catch (err) {
      console.error('Album fetch error:', err);
    } finally {
      setIsLoadingAlbumPage(false);
    }
  }, [navigateTo]);

  // ----- Fetch Artist Page Data -----
  const openArtistPage = useCallback(async (artistId) => {
    if (!artistId) return;
    setIsLoadingArtistPage(true);
    setArtistPageData(null);
    setArtistPageTopSongs([]);
    setArtistPageAlbums([]);
    setArtistPageSingles([]);
    setArtistPageSimilar([]);
    setArtistShowAllSongs(false);
    setArtistShowAllAlbums(false);
    setArtistShowAllSingles(false);
    navigateTo('artist');

    try {
      const [artistRes, albumsRes] = await Promise.all([
        fetch(`${ARTIST_API}${artistId}?songCount=30&albumCount=10&sortBy=popularity&sortOrder=desc`),
        fetch(`${ARTIST_ALBUMS_API}${artistId}/albums?sortBy=popularity&sortOrder=desc`)
      ]);

      const artistJson = await artistRes.json();
      const albumsJson = await albumsRes.json();

      if (artistJson.success && artistJson.data) {
        const d = artistJson.data;
        setArtistPageData({
          id: d.id,
          name: d.name,
          url: d.url,
          image: getImageUrl(d.image),
          followerCount: d.followerCount || d.fanCount || 0,
          isVerified: d.isVerified,
          dominantLanguage: d.dominantLanguage,
          dominantType: d.dominantType,
          bio: d.bio || [],
          dob: d.dob,
          wiki: d.wiki,
          fb: d.fb,
          twitter: d.twitter,
          availableLanguages: d.availableLanguages || [],
        });
        setArtistPageTopSongs(d.topSongs || []);
        setArtistPageSingles(d.singles || []);
        setArtistPageSimilar(d.similarArtists || []);

        if (albumsJson.success && albumsJson.data?.albums) {
          setArtistPageAlbums(albumsJson.data.albums);
        } else if (d.topAlbums) {
          setArtistPageAlbums(d.topAlbums);
        }
      }
    } catch (err) {
      console.error('Artist page fetch error:', err);
    } finally {
      setIsLoadingArtistPage(false);
    }
  }, [navigateTo]);

  // ----- Fetch Artist Details for player section -----
  const fetchArtist = useCallback(async (artistId) => {
    if (!artistId) return;
    setIsLoadingArtist(true);
    try {
      const res = await fetch(`${ARTIST_API}${artistId}?songCount=15&sortBy=popularity&sortOrder=desc`);
      const data = await res.json();
      if (data.success && data.data) {
        setArtistData({
          id: data.data.id,
          name: data.data.name,
          image: getImageUrl(data.data.image),
          followerCount: data.data.followerCount || data.data.fanCount || 0,
          isVerified: data.data.isVerified,
        });
        setArtistTopSongs(data.data.topSongs || []);
      }
    } catch (err) {
      console.error('Artist fetch error:', err);
      setArtistData(null);
      setArtistTopSongs([]);
    } finally {
      setIsLoadingArtist(false);
    }
  }, []);

  // ----- Play song by ID (from global search) -----
  const playSongById = async (songId) => {
    setIsLoadingTrack(true);
    navigateTo('player');
    setArtistData(null);
    setArtistTopSongs([]);
    setShowArtistSongs(false);

    try {
      const res = await fetch(`${SONG_API}${songId}`);
      const data = await res.json();
      if (data.success && data.data && data.data.length > 0) {
        const songData = data.data[0];
        const track = buildTrackFromSongData(songData);
        setCurrentTrack(track);
        setProgress(0);
        setDuration(songData.duration || 0);
        setQueue([]);
        setQueueIndex(-1);
        if (track.artistId) fetchArtist(track.artistId);
      }
    } catch (err) {
      console.error('Error fetching song:', err);
    } finally {
      setIsLoadingTrack(false);
    }
  };

  // ----- Handle clicking a search result -----
  const handleSearchResultClick = (item) => {
    const type = item.type;
    if (type === 'song') {
      playSongById(item.id);
    } else if (type === 'album') {
      openAlbumPage(item.id);
    } else if (type === 'artist') {
      openArtistPage(item.id);
    } else if (type === 'playlist') {
      // For playlists we don't have a playlist page yet
      // Could be extended in the future
    } else {
      // topQuery results - determine type from data
      if (item.primaryArtists || item.singers) {
        playSongById(item.id);
      } else if (item.songIds) {
        openAlbumPage(item.id);
      } else {
        openArtistPage(item.id);
      }
    }
  };

  // Determine type for top query items
  const getTopQueryItemType = (item) => {
    if (item.type) return item.type;
    if (item.primaryArtists || item.singers) return 'song';
    if (item.songIds) return 'album';
    return 'artist';
  };

  // ----- Play a song from raw song data -----
  const playSongData = (songData, songList = [], fromPage = false) => {
    const track = buildTrackFromSongData(songData);
    setCurrentTrack(track);
    setProgress(0);
    setDuration(songData.duration || 0);

    if (songList.length > 0) {
      setQueue(songList);
      const idx = songList.findIndex(s => s.id === songData.id);
      setQueueIndex(idx >= 0 ? idx : 0);
    } else {
      setQueue([]);
      setQueueIndex(-1);
    }

    if (track.artistId && track.artistId !== artistData?.id) {
      fetchArtist(track.artistId);
    }

    if (currentView !== 'player') {
      navigateTo('player');
    }
  };

  // ----- Play all songs from album -----
  const playAlbumAll = (songs, startIndex = 0) => {
    if (!songs || songs.length === 0) return;
    const song = songs[startIndex] || songs[0];
    playSongData(song, songs, true);
  };

  const shuffleAlbum = (songs) => {
    if (!songs || songs.length === 0) return;
    const shuffled = [...songs].sort(() => Math.random() - 0.5);
    playSongData(shuffled[0], shuffled, true);
  };

  // ----- Audio Playback -----
  useEffect(() => {
    if (currentTrack?.streamUrl && audioRef.current) {
      audioRef.current.src = currentTrack.streamUrl;
      audioRef.current.load();
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(e => console.error('Playback error:', e));
    }
  }, [currentTrack]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (!audioRef.current || !currentTrack?.streamUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current && !isDragging) {
      setProgress(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) setDuration(audioRef.current.duration);
  };

  const handleProgressMouseDown = (e) => {
    setIsDragging(true);
    const update = (ev) => {
      if (!progressRef.current) return;
      const rect = progressRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(ev.clientX - rect.left, rect.width));
      setProgress((x / rect.width) * duration);
    };
    update(e);
    const onUp = (ev) => {
      if (!progressRef.current || !audioRef.current) return;
      const rect = progressRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(ev.clientX - rect.left, rect.width));
      audioRef.current.currentTime = (x / rect.width) * duration;
      setIsDragging(false);
      document.removeEventListener('mousemove', update);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', update);
    document.addEventListener('mouseup', onUp);
  };

  const handleNext = async () => {
    if (queue.length > 0 && queueIndex < queue.length - 1) {
      const nextIndex = queueIndex + 1;
      const nextSong = queue[nextIndex];
      setQueueIndex(nextIndex);
      if (nextSong.downloadUrl) {
        const track = buildTrackFromSongData(nextSong);
        setCurrentTrack(track);
        setProgress(0);
        setDuration(nextSong.duration || 0);
        if (track.artistId && track.artistId !== artistData?.id) {
          fetchArtist(track.artistId);
        }
      } else {
        await playSongById(nextSong.id);
      }
      return;
    }
    if (queue.length > 0) {
      const nextSong = queue[0];
      setQueueIndex(0);
      if (nextSong.downloadUrl) {
        const track = buildTrackFromSongData(nextSong);
        setCurrentTrack(track);
        setProgress(0);
        setDuration(nextSong.duration || 0);
        if (track.artistId && track.artistId !== artistData?.id) {
          fetchArtist(track.artistId);
        }
      } else {
        await playSongById(nextSong.id);
      }
    }
  };

  const handlePrev = async () => {
    if (!audioRef.current) return;
    if (audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      setProgress(0);
      return;
    }
    if (queue.length > 0) {
      const prevIndex = (queueIndex - 1 + queue.length) % queue.length;
      const prevSong = queue[prevIndex];
      setQueueIndex(prevIndex);
      if (prevSong.downloadUrl) {
        const track = buildTrackFromSongData(prevSong);
        setCurrentTrack(track);
        setProgress(0);
        setDuration(prevSong.duration || 0);
        if (track.artistId && track.artistId !== artistData?.id) {
          fetchArtist(track.artistId);
        }
      } else {
        await playSongById(prevSong.id);
      }
    }
  };

  const toggleMute = () => setIsMuted(!isMuted);
  const handleVolumeChange = (e) => {
    setVolume(parseFloat(e.target.value));
    if (isMuted) setIsMuted(false);
  };

  const progressPercentage = duration ? (progress / duration) * 100 : 0;
  const bgImage =
    currentView === 'player' && currentTrack?.coverUrl ? currentTrack.coverUrl
      : currentView === 'artist' && artistPageData?.image ? artistPageData.image
        : currentView === 'album' && albumPageData?.image ? albumPageData.image
          : null;
  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const filteredArtistSongs = artistTopSongs.filter(s => s.id !== currentTrack?.id);

  const visibleTopSongs = artistShowAllSongs ? artistPageTopSongs : artistPageTopSongs.slice(0, 5);
  const visibleAlbums = artistShowAllAlbums ? artistPageAlbums : artistPageAlbums.slice(0, 6);
  const visibleSingles = artistShowAllSingles ? artistPageSingles : artistPageSingles.slice(0, 5);

  const bioText = artistPageData?.bio?.map(b => b.text).filter(Boolean).join(' ') || '';
  const albumTotalDuration = albumPageSongs.reduce((sum, s) => sum + (s.duration || 0), 0);

  // ----- Helper: get type icon -----
  const getTypeIcon = (type, size = 14) => {
    switch (type) {
      case 'song': return <Music size={size} />;
      case 'album': return <Disc size={size} />;
      case 'artist': return <Mic2 size={size} />;
      case 'playlist': return <Library size={size} />;
      default: return <Music size={size} />;
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case 'song': return 'Song';
      case 'album': return 'Album';
      case 'artist': return 'Artist';
      case 'playlist': return 'Playlist';
      default: return 'Result';
    }
  };

  // ===== Render search result items =====
  const renderTopResult = () => {
    if (topQueryResults.length === 0) return null;
    const item = topQueryResults[0];
    const type = getTopQueryItemType(item);
    const img = getImageUrl(item.image);

    return (
      <div className="gs-top-result">
        <h3 className="gs-section-title">
          <TrendingUp size={16} />
          Top Result
        </h3>
        <button
          className="gs-top-card"
          onClick={() => handleSearchResultClick({ ...item, type })}
        >
          <img
            src={img}
            alt={item.title}
            className={`gs-top-card__img ${type === 'artist' ? 'gs-top-card__img--round' : ''}`}
          />
          <div className="gs-top-card__info">
            <span className="gs-top-card__title">{item.title}</span>
            <span className="gs-top-card__desc">
              {item.description && (
                <span dangerouslySetInnerHTML={{ __html: item.description }} />
              )}
            </span>
            <span className="gs-top-card__badge">
              {getTypeIcon(type, 12)}
              {getTypeLabel(type)}
            </span>
          </div>
          <div className="gs-top-card__play">
            <Play size={22} fill="#fff" color="#fff" />
          </div>
        </button>
      </div>
    );
  };

  const renderSongRow = (item, index) => {
    const img = getImageUrl(item.image);
    const isActive = currentTrack?.id === item.id;
    return (
      <button
        key={item.id + '-' + index}
        className={`gs-song-row ${isActive ? 'gs-song-row--active' : ''}`}
        onClick={() => handleSearchResultClick({ ...item, type: 'song' })}
        style={{ '--j': index }}
      >
        <img src={img} alt="" className="gs-song-row__img" />
        <div className="gs-song-row__info">
          <span className="gs-song-row__title">{item.title}</span>
          <span className="gs-song-row__meta">
            {item.singers || item.primaryArtists || item.description || ''}
          </span>
        </div>
        {item.language && (
          <span className="gs-song-row__lang">{item.language}</span>
        )}
        <div className="gs-song-row__play">
          {isActive && isPlaying ? (
            <Pause size={14} fill="#fff" color="#fff" />
          ) : (
            <Play size={14} fill="#fff" color="#fff" />
          )}
        </div>
      </button>
    );
  };

  const renderAlbumCard = (item, index) => {
    const img = getImageUrl(item.image);
    return (
      <button
        key={item.id + '-' + index}
        className="gs-album-card"
        onClick={() => handleSearchResultClick({ ...item, type: 'album' })}
        style={{ '--i': index }}
      >
        <div className="gs-album-card__art">
          <img src={img} alt={item.title} loading="lazy" />
          <div className="gs-album-card__overlay">
            <div className="gs-album-card__play-btn">
              <Play size={20} fill="#fff" color="#fff" />
            </div>
          </div>
        </div>
        <div className="gs-album-card__info">
          <span className="gs-album-card__name">{item.title}</span>
          <span className="gs-album-card__meta">
            {item.artist || item.description || ''}
            {item.year && <span> · {item.year}</span>}
          </span>
        </div>
      </button>
    );
  };

  const renderArtistCard = (item, index) => {
    const img = getImageUrl(item.image);
    return (
      <button
        key={item.id + '-' + index}
        className="gs-artist-card"
        onClick={() => handleSearchResultClick({ ...item, type: 'artist' })}
        style={{ '--i': index }}
      >
        {img ? (
          <img src={img} alt={item.title} className="gs-artist-card__img" />
        ) : (
          <div className="gs-artist-card__placeholder">
            <User size={28} />
          </div>
        )}
        <span className="gs-artist-card__name">{item.title}</span>
        <span className="gs-artist-card__type">
          {item.description || 'Artist'}
        </span>
      </button>
    );
  };

  const renderPlaylistCard = (item, index) => {
    const img = getImageUrl(item.image);
    return (
      <div
        key={item.id + '-' + index}
        className="gs-playlist-card"
        style={{ '--i': index }}
      >
        <div className="gs-playlist-card__art">
          <img src={img} alt={item.title} loading="lazy" />
        </div>
        <div className="gs-playlist-card__info">
          <span className="gs-playlist-card__name">{item.title}</span>
          <span className="gs-playlist-card__meta">
            {item.description || ''}
            {item.language && <span> · {item.language}</span>}
          </span>
        </div>
      </div>
    );
  };

  // All tab content
  const renderAllTab = () => (
    <>
      {/* Top Result + Quick Songs */}
      {(topQueryResults.length > 0 || songResults.length > 0) && (
        <div className="gs-top-row">
          {renderTopResult()}
          {songResults.length > 0 && (
            <div className="gs-quick-songs">
              <h3 className="gs-section-title">
                <Music size={16} />
                Songs
              </h3>
              <div className="gs-song-list">
                {songResults.slice(0, 4).map((s, i) => renderSongRow(s, i))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Albums */}
      {albumResults.length > 0 && (
        <div className="gs-section">
          <h3 className="gs-section-title">
            <Disc size={16} />
            Albums
          </h3>
          <div className="gs-scroll-row">
            {albumResults.map((a, i) => renderAlbumCard(a, i))}
          </div>
        </div>
      )}

      {/* Artists */}
      {artistResults.length > 0 && (
        <div className="gs-section">
          <h3 className="gs-section-title">
            <Mic2 size={16} />
            Artists
          </h3>
          <div className="gs-scroll-row">
            {artistResults.map((a, i) => renderArtistCard(a, i))}
          </div>
        </div>
      )}

      {/* Playlists */}
      {playlistResults.length > 0 && (
        <div className="gs-section">
          <h3 className="gs-section-title">
            <Library size={16} />
            Playlists
          </h3>
          <div className="gs-scroll-row">
            {playlistResults.map((p, i) => renderPlaylistCard(p, i))}
          </div>
        </div>
      )}
    </>
  );

  const renderSongsTab = () => (
    songResults.length > 0 ? (
      <div className="gs-section">
        <div className="gs-song-list gs-song-list--full">
          {songResults.map((s, i) => renderSongRow(s, i))}
        </div>
      </div>
    ) : (
      <div className="state-msg state-msg--empty">
        <Music2 size={32} strokeWidth={1} />
        <p>No songs found</p>
      </div>
    )
  );

  const renderAlbumsTab = () => (
    albumResults.length > 0 ? (
      <div className="gs-section">
        <div className="gs-grid">
          {albumResults.map((a, i) => renderAlbumCard(a, i))}
        </div>
      </div>
    ) : (
      <div className="state-msg state-msg--empty">
        <Disc size={32} strokeWidth={1} />
        <p>No albums found</p>
      </div>
    )
  );

  const renderArtistsTab = () => (
    artistResults.length > 0 ? (
      <div className="gs-section">
        <div className="gs-grid gs-grid--artists">
          {artistResults.map((a, i) => renderArtistCard(a, i))}
        </div>
      </div>
    ) : (
      <div className="state-msg state-msg--empty">
        <Mic2 size={32} strokeWidth={1} />
        <p>No artists found</p>
      </div>
    )
  );

  const renderPlaylistsTab = () => (
    playlistResults.length > 0 ? (
      <div className="gs-section">
        <div className="gs-grid">
          {playlistResults.map((p, i) => renderPlaylistCard(p, i))}
        </div>
      </div>
    ) : (
      <div className="state-msg state-msg--empty">
        <Library size={32} strokeWidth={1} />
        <p>No playlists found</p>
      </div>
    )
  );

  return (
    <div className="app-container">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleNext}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <div className="ambient-base" />
      <div
        className={`ambient-art ${bgImage ? 'visible' : ''}`}
        style={bgImage ? { backgroundImage: `url(${bgImage})` } : {}}
      />
      <div className="noise-overlay" />

      {/* ===== SEARCH VIEW ===== */}
      <div className={`search-view ${currentView === 'search' ? 'active' : 'hidden'}`}>
        <div className={`hero ${hasAnyResults ? 'hero--compact' : ''}`}>
          <div className="hero__icon">
            <JaxsifyMark size={hasAnyResults ? 26 : 38} />
          </div>
          <h1 className="hero__title">Ja<span className="hero__title-x">x</span>sify</h1>
          {!hasAnyResults && <p className="hero__tagline">Stream anything, instantly</p>}
        </div>

        <div className={`search-bar ${hasAnyResults ? 'search-bar--pinned' : ''}`}>
          <div className="search-bar__inner">
            <Search size={18} className="search-bar__icon" strokeWidth={2} />
            <input
              ref={searchInputRef}
              type="text"
              className="search-bar__input"
              placeholder="Search songs, artists, albums..."
              value={searchQuery}
              onChange={handleSearchInput}
              autoFocus
            />
            {searchQuery && (
              <button className="search-bar__clear" onClick={clearSearch} aria-label="Clear">
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Search Tabs */}
        {hasAnyResults && !isSearching && totalResults > 0 && (
          <div className="search-tabs">
            {SEARCH_TABS.map(tab => {
              // Count for each tab
              let count = 0;
              if (tab.id === 'all') count = totalResults;
              else if (tab.id === 'songs') count = songResults.length;
              else if (tab.id === 'albums') count = albumResults.length;
              else if (tab.id === 'artists') count = artistResults.length;
              else if (tab.id === 'playlists') count = playlistResults.length;

              if (tab.id !== 'all' && count === 0) return null;

              return (
                <button
                  key={tab.id}
                  className={`search-tab ${activeSearchTab === tab.id ? 'search-tab--active' : ''}`}
                  onClick={() => setActiveSearchTab(tab.id)}
                >
                  {tab.label}
                  {tab.id !== 'all' && count > 0 && (
                    <span className="search-tab__count">{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {isSearching && (
          <div className="state-msg">
            <Loader size={20} className="spinner" />
            <span>Searching everywhere...</span>
          </div>
        )}

        {hasNoResults && (
          <div className="state-msg state-msg--empty">
            <Music2 size={40} strokeWidth={1} />
            <p>Nothing found — try another query</p>
          </div>
        )}

        {/* Search Results */}
        {!isSearching && hasAnyResults && totalResults > 0 && (
          <div className="gs-results">
            {activeSearchTab === 'all' && renderAllTab()}
            {activeSearchTab === 'songs' && renderSongsTab()}
            {activeSearchTab === 'albums' && renderAlbumsTab()}
            {activeSearchTab === 'artists' && renderArtistsTab()}
            {activeSearchTab === 'playlists' && renderPlaylistsTab()}
          </div>
        )}

        {currentTrack && currentView === 'search' && (
          <div className="mini-bar" onClick={() => navigateTo('player')}>
            <div className="mini-bar__progress" style={{ width: `${progressPercentage}%` }} />
            <img src={currentTrack.coverUrl} alt="" className="mini-bar__cover" />
            <div className="mini-bar__info">
              <span className="mini-bar__title">{currentTrack.title}</span>
              <span className="mini-bar__artist">{currentTrack.artist}</span>
            </div>
            <button
              className="mini-bar__toggle"
              onClick={(e) => { e.stopPropagation(); togglePlay(); }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={18} fill="#fff" /> : <Play size={18} fill="#fff" style={{ marginLeft: 2 }} />}
            </button>
          </div>
        )}
      </div>

      {/* ===== PLAYER VIEW ===== */}
      <div className={`player-view ${currentView === 'player' ? 'active' : 'hidden'}`}>
        <button className="nav-back" onClick={goBack} aria-label="Back">
          <ArrowLeft size={22} strokeWidth={2.5} />
        </button>

        {isLoadingTrack ? (
          <div className="state-msg state-msg--center">
            <Loader size={36} className="spinner" />
            <p>Loading...</p>
          </div>
        ) : currentTrack ? (
          <div className="player-scroll">
            <div className="player">
              <div className="player__art-wrap">
                <div className="player__art-glow" style={{ backgroundImage: `url(${currentTrack.coverUrl})` }} />
                <div className={`player__art ${isPlaying ? 'player__art--playing' : ''}`}>
                  <img src={currentTrack.coverUrl} alt={currentTrack.title} />
                </div>
              </div>

              <div className="player__info">
                <h2 className="player__title">{currentTrack.title}</h2>
                <div className="player__sub-info">
                  <button
                    className="player__artist-link"
                    onClick={() => currentTrack.artistId && openArtistPage(currentTrack.artistId)}
                    disabled={!currentTrack.artistId}
                  >
                    {currentTrack.artist}
                  </button>
                  {currentTrack.album && currentTrack.albumId && (
                    <>
                      <span className="player__info-sep">·</span>
                      <button
                        className="player__album-link"
                        onClick={() => openAlbumPage(currentTrack.albumId)}
                      >
                        {currentTrack.album}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="seek">
                <div className="seek__track" ref={progressRef} onMouseDown={handleProgressMouseDown}>
                  <div className="seek__fill" style={{ width: `${progressPercentage}%` }}>
                    <div className="seek__thumb" />
                  </div>
                </div>
                <div className="seek__times">
                  <span>{formatTime(progress)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="controls">
                <button className="ctrl ctrl--skip" onClick={handlePrev} aria-label="Previous">
                  <SkipBack size={24} fill="currentColor" />
                </button>
                <button className="ctrl ctrl--main" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>
                  {isPlaying
                    ? <Pause size={28} fill="currentColor" />
                    : <Play size={28} fill="currentColor" style={{ marginLeft: 3 }} />
                  }
                </button>
                <button className="ctrl ctrl--skip" onClick={handleNext} aria-label="Next">
                  <SkipForward size={24} fill="currentColor" />
                </button>
              </div>

              <div className="vol">
                <button className="vol__btn" onClick={toggleMute} aria-label="Mute">
                  <VolumeIcon size={16} />
                </button>
                <div className="vol__track-wrap">
                  <input
                    type="range" min="0" max="1" step="0.01"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="vol__slider"
                  />
                  <div className="vol__fill" style={{ width: `${(isMuted ? 0 : volume) * 100}%` }} />
                </div>
              </div>
            </div>

            {(artistData || isLoadingArtist) && (
              <div className="artist-section">
                {artistData && (
                  <div
                    className="artist-header artist-header--clickable"
                    onClick={() => artistData.id && openArtistPage(artistData.id)}
                  >
                    {artistData.image ? (
                      <img src={artistData.image} alt={artistData.name} className="artist-header__img" />
                    ) : (
                      <div className="artist-header__placeholder">
                        <User size={20} />
                      </div>
                    )}
                    <div className="artist-header__info">
                      <span className="artist-header__name">{artistData.name}</span>
                      {artistData.followerCount > 0 && (
                        <span className="artist-header__fans">{formatCount(artistData.followerCount)} followers</span>
                      )}
                    </div>
                    {artistData.isVerified && (
                      <span className="artist-header__verified" title="Verified">✓</span>
                    )}
                    <ChevronRight size={16} className="artist-header__arrow" />
                  </div>
                )}

                {filteredArtistSongs.length > 0 && (
                  <button
                    className="artist-songs-toggle"
                    onClick={() => setShowArtistSongs(!showArtistSongs)}
                    aria-expanded={showArtistSongs}
                  >
                    <div className="artist-songs-toggle__left">
                      <ListMusic size={16} />
                      <span>More from {artistData?.name || 'Artist'}</span>
                      <span className="artist-songs-toggle__count">{filteredArtistSongs.length}</span>
                    </div>
                    <svg
                      className={`artist-songs-toggle__chevron ${showArtistSongs ? 'open' : ''}`}
                      width="16" height="16" viewBox="0 0 16 16" fill="none"
                    >
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}

                {isLoadingArtist && !artistData && (
                  <div className="artist-loading">
                    <Loader size={16} className="spinner" />
                    <span>Loading artist...</span>
                  </div>
                )}

                {showArtistSongs && filteredArtistSongs.length > 0 && (
                  <div className="artist-songs">
                    {filteredArtistSongs.map((s, i) => {
                      const img = getImageUrl(s.image);
                      const name = s.artists?.primary?.[0]?.name || artistData?.name || '';
                      return (
                        <button
                          key={s.id}
                          className="artist-song"
                          onClick={() => playSongData(s)}
                          style={{ '--j': i }}
                        >
                          <span className="artist-song__num">{i + 1}</span>
                          <img src={img} alt="" className="artist-song__cover" />
                          <div className="artist-song__info">
                            <span className="artist-song__title">{s.name}</span>
                            <span className="artist-song__meta">
                              {s.playCount ? `${formatCount(s.playCount)} plays` : name}
                            </span>
                          </div>
                          {s.duration > 0 && (
                            <span className="artist-song__dur">{formatTime(s.duration)}</span>
                          )}
                          <div className="artist-song__play-icon">
                            <Play size={14} fill="#fff" color="#fff" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* ===== ARTIST PAGE VIEW ===== */}
      <div className={`artist-page-view ${currentView === 'artist' ? 'active' : 'hidden'}`}>
        <button className="nav-back" onClick={goBack} aria-label="Back">
          <ArrowLeft size={22} strokeWidth={2.5} />
        </button>

        {isLoadingArtistPage ? (
          <div className="state-msg state-msg--center">
            <Loader size={36} className="spinner" />
            <p>Loading artist...</p>
          </div>
        ) : artistPageData ? (
          <div className="artist-page-scroll">
            <div className="ap-hero">
              <div
                className="ap-hero__bg"
                style={artistPageData.image ? { backgroundImage: `url(${artistPageData.image})` } : {}}
              />
              <div className="ap-hero__overlay" />
              <div className="ap-hero__content">
                <div className="ap-hero__img-wrap">
                  {artistPageData.image ? (
                    <img src={artistPageData.image} alt={artistPageData.name} className="ap-hero__img" />
                  ) : (
                    <div className="ap-hero__img-placeholder">
                      <User size={48} />
                    </div>
                  )}
                </div>
                <div className="ap-hero__info">
                  <div className="ap-hero__name-row">
                    <h1 className="ap-hero__name">{artistPageData.name}</h1>
                    {artistPageData.isVerified && (
                      <BadgeCheck size={22} className="ap-hero__badge" />
                    )}
                  </div>
                  <div className="ap-hero__stats">
                    {artistPageData.followerCount > 0 && (
                      <span className="ap-hero__stat">
                        <Users size={14} />
                        {formatCount(artistPageData.followerCount)} followers
                      </span>
                    )}
                    {artistPageData.dominantLanguage && (
                      <span className="ap-hero__stat">
                        <Globe size={14} />
                        {artistPageData.dominantLanguage}
                      </span>
                    )}
                    {artistPageData.dominantType && (
                      <span className="ap-hero__stat">
                        <Music size={14} />
                        {artistPageData.dominantType}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {bioText && (
              <div className="ap-section">
                <p className="ap-bio" dangerouslySetInnerHTML={{ __html: bioText }} />
              </div>
            )}

            {artistPageTopSongs.length > 0 && (
              <div className="ap-section">
                <div className="ap-section__header">
                  <h2 className="ap-section__title">
                    <Music2 size={18} />
                    Popular Songs
                  </h2>
                  {artistPageTopSongs.length > 5 && (
                    <button
                      className="ap-section__see-all"
                      onClick={() => setArtistShowAllSongs(!artistShowAllSongs)}
                    >
                      {artistShowAllSongs ? 'Show less' : `See all (${artistPageTopSongs.length})`}
                    </button>
                  )}
                </div>
                <div className="ap-song-list">
                  {visibleTopSongs.map((s, i) => {
                    const img = getImageUrl(s.image);
                    const isCurrentlyPlaying = currentTrack?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        className={`ap-song ${isCurrentlyPlaying ? 'ap-song--active' : ''}`}
                        onClick={() => playSongData(s, artistPageTopSongs, true)}
                        style={{ '--j': i }}
                      >
                        <span className="ap-song__num">{i + 1}</span>
                        <img src={img} alt="" className="ap-song__cover" />
                        <div className="ap-song__info">
                          <span className="ap-song__title">{s.name}</span>
                          <span className="ap-song__meta">
                            {s.album?.name && <span>{s.album.name}</span>}
                            {s.playCount > 0 && <span> · {formatCount(s.playCount)} plays</span>}
                          </span>
                        </div>
                        {s.duration > 0 && (
                          <span className="ap-song__dur">{formatTime(s.duration)}</span>
                        )}
                        <div className="ap-song__play-icon">
                          {isCurrentlyPlaying && isPlaying ? (
                            <Pause size={14} fill="#fff" color="#fff" />
                          ) : (
                            <Play size={14} fill="#fff" color="#fff" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {artistPageAlbums.length > 0 && (
              <div className="ap-section">
                <div className="ap-section__header">
                  <h2 className="ap-section__title">
                    <Disc size={18} />
                    Albums
                  </h2>
                  {artistPageAlbums.length > 6 && (
                    <button
                      className="ap-section__see-all"
                      onClick={() => setArtistShowAllAlbums(!artistShowAllAlbums)}
                    >
                      {artistShowAllAlbums ? 'Show less' : `See all (${artistPageAlbums.length})`}
                    </button>
                  )}
                </div>
                <div className="ap-album-grid">
                  {visibleAlbums.map((album, i) => {
                    const img = getImageUrl(album.image);
                    return (
                      <div
                        key={album.id}
                        className="ap-album-card"
                        style={{ '--i': i }}
                        onClick={() => openAlbumPage(album.id)}
                      >
                        <div className="ap-album-card__art">
                          <img src={img} alt={album.name} loading="lazy" />
                          {album.songs && album.songs.length > 0 && (
                            <button
                              className="ap-album-card__play"
                              onClick={(e) => {
                                e.stopPropagation();
                                playSongData(album.songs[0], album.songs, true);
                              }}
                              aria-label={`Play ${album.name}`}
                            >
                              <Play size={20} fill="#fff" color="#fff" />
                            </button>
                          )}
                        </div>
                        <div className="ap-album-card__info">
                          <span className="ap-album-card__name">{album.name}</span>
                          <span className="ap-album-card__meta">
                            {album.year && <span>{album.year}</span>}
                            {album.songCount > 0 && <span> · {album.songCount} songs</span>}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {artistPageSingles.length > 0 && (
              <div className="ap-section">
                <div className="ap-section__header">
                  <h2 className="ap-section__title">
                    <Music size={18} />
                    Singles
                  </h2>
                  {artistPageSingles.length > 5 && (
                    <button
                      className="ap-section__see-all"
                      onClick={() => setArtistShowAllSingles(!artistShowAllSingles)}
                    >
                      {artistShowAllSingles ? 'Show less' : `See all (${artistPageSingles.length})`}
                    </button>
                  )}
                </div>
                <div className="ap-song-list">
                  {visibleSingles.map((s, i) => {
                    const img = getImageUrl(s.image);
                    const isCurrentlyPlaying = currentTrack?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        className={`ap-song ${isCurrentlyPlaying ? 'ap-song--active' : ''}`}
                        onClick={() => playSongData(s, artistPageSingles, true)}
                        style={{ '--j': i }}
                      >
                        <span className="ap-song__num">{i + 1}</span>
                        <img src={img} alt="" className="ap-song__cover" />
                        <div className="ap-song__info">
                          <span className="ap-song__title">{s.name}</span>
                          <span className="ap-song__meta">
                            {s.year && <span>{s.year}</span>}
                            {s.playCount > 0 && <span> · {formatCount(s.playCount)} plays</span>}
                          </span>
                        </div>
                        {s.duration > 0 && (
                          <span className="ap-song__dur">{formatTime(s.duration)}</span>
                        )}
                        <div className="ap-song__play-icon">
                          {isCurrentlyPlaying && isPlaying ? (
                            <Pause size={14} fill="#fff" color="#fff" />
                          ) : (
                            <Play size={14} fill="#fff" color="#fff" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {artistPageSimilar.length > 0 && (
              <div className="ap-section">
                <div className="ap-section__header">
                  <h2 className="ap-section__title">
                    <Users size={18} />
                    Similar Artists
                  </h2>
                </div>
                <div className="ap-similar-grid">
                  {artistPageSimilar.slice(0, 10).map((sa, i) => {
                    const img = getImageUrl(sa.image);
                    return (
                      <button
                        key={sa.id}
                        className="ap-similar-card"
                        onClick={() => openArtistPage(sa.id)}
                        style={{ '--i': i }}
                      >
                        {img ? (
                          <img src={img} alt={sa.name} className="ap-similar-card__img" />
                        ) : (
                          <div className="ap-similar-card__placeholder">
                            <User size={24} />
                          </div>
                        )}
                        <span className="ap-similar-card__name">{sa.name}</span>
                        {sa.dominantType && (
                          <span className="ap-similar-card__type">{sa.dominantType}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ height: currentTrack ? 100 : 40 }} />
          </div>
        ) : null}

        {currentTrack && currentView === 'artist' && (
          <div className="mini-bar" onClick={() => navigateTo('player')}>
            <div className="mini-bar__progress" style={{ width: `${progressPercentage}%` }} />
            <img src={currentTrack.coverUrl} alt="" className="mini-bar__cover" />
            <div className="mini-bar__info">
              <span className="mini-bar__title">{currentTrack.title}</span>
              <span className="mini-bar__artist">{currentTrack.artist}</span>
            </div>
            <button
              className="mini-bar__toggle"
              onClick={(e) => { e.stopPropagation(); togglePlay(); }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={18} fill="#fff" /> : <Play size={18} fill="#fff" style={{ marginLeft: 2 }} />}
            </button>
          </div>
        )}
      </div>

      {/* ===== ALBUM PAGE VIEW ===== */}
      <div className={`album-page-view ${currentView === 'album' ? 'active' : 'hidden'}`}>
        <button className="nav-back" onClick={goBack} aria-label="Back">
          <ArrowLeft size={22} strokeWidth={2.5} />
        </button>

        {isLoadingAlbumPage ? (
          <div className="state-msg state-msg--center">
            <Loader size={36} className="spinner" />
            <p>Loading album...</p>
          </div>
        ) : albumPageData ? (
          <div className="album-page-scroll">
            <div className="alb-hero">
              <div
                className="alb-hero__bg"
                style={albumPageData.image ? { backgroundImage: `url(${albumPageData.image})` } : {}}
              />
              <div className="alb-hero__overlay" />
              <div className="alb-hero__content">
                <div className="alb-hero__art">
                  {albumPageData.image ? (
                    <img src={albumPageData.image} alt={albumPageData.name} className="alb-hero__img" />
                  ) : (
                    <div className="alb-hero__img-placeholder">
                      <Disc size={48} />
                    </div>
                  )}
                </div>
                <div className="alb-hero__info">
                  <span className="alb-hero__type">Album</span>
                  <h1 className="alb-hero__name">{albumPageData.name}</h1>
                  {albumPageData.description && (
                    <p className="alb-hero__desc" dangerouslySetInnerHTML={{ __html: albumPageData.description }} />
                  )}
                  <div className="alb-hero__meta-row">
                    {albumPageData.primaryArtists.length > 0 && (
                      <div className="alb-hero__artists">
                        {albumPageData.primaryArtists.map((a, i) => (
                          <span key={a.id}>
                            <button
                              className="alb-hero__artist-link"
                              onClick={() => openArtistPage(a.id)}
                            >
                              {a.name}
                            </button>
                            {i < albumPageData.primaryArtists.length - 1 && ', '}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="alb-hero__stats">
                      {albumPageData.year && (
                        <span className="alb-hero__stat">
                          <Calendar size={13} />
                          {albumPageData.year}
                        </span>
                      )}
                      {albumPageData.songCount > 0 && (
                        <span className="alb-hero__stat">
                          <Hash size={13} />
                          {albumPageData.songCount} {albumPageData.songCount === 1 ? 'song' : 'songs'}
                        </span>
                      )}
                      {albumTotalDuration > 0 && (
                        <span className="alb-hero__stat">
                          <Clock size={13} />
                          {formatTotalDuration(albumTotalDuration)}
                        </span>
                      )}
                      {albumPageData.playCount > 0 && (
                        <span className="alb-hero__stat">
                          <Play size={13} />
                          {formatCount(albumPageData.playCount)} plays
                        </span>
                      )}
                    </div>
                    {albumPageData.language && (
                      <span className="alb-hero__lang">{albumPageData.language}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {albumPageSongs.length > 0 && (
              <div className="alb-actions">
                <button
                  className="alb-actions__play"
                  onClick={() => playAlbumAll(albumPageSongs, 0)}
                >
                  <Play size={20} fill="#fff" color="#fff" />
                  <span>Play All</span>
                </button>
                <button
                  className="alb-actions__shuffle"
                  onClick={() => shuffleAlbum(albumPageSongs)}
                >
                  <Shuffle size={18} />
                  <span>Shuffle</span>
                </button>
              </div>
            )}

            {albumPageSongs.length > 0 && (
              <div className="alb-section">
                <div className="alb-song-list">
                  {albumPageSongs.map((s, i) => {
                    const img = getImageUrl(s.image);
                    const isCurrentlyPlaying = currentTrack?.id === s.id;
                    const songArtists = getAllArtistNames(s.artists);
                    return (
                      <button
                        key={s.id}
                        className={`alb-song ${isCurrentlyPlaying ? 'alb-song--active' : ''}`}
                        onClick={() => playSongData(s, albumPageSongs, true)}
                        style={{ '--j': i }}
                      >
                        <span className="alb-song__num">
                          {isCurrentlyPlaying && isPlaying ? (
                            <span className="alb-song__eq">
                              <span /><span /><span />
                            </span>
                          ) : (
                            i + 1
                          )}
                        </span>
                        <img src={img} alt="" className="alb-song__cover" />
                        <div className="alb-song__info">
                          <span className="alb-song__title">{s.name}</span>
                          <span className="alb-song__meta">
                            {songArtists}
                            {s.playCount > 0 && <span> · {formatCount(s.playCount)} plays</span>}
                          </span>
                        </div>
                        {s.explicitContent && (
                          <span className="alb-song__explicit">E</span>
                        )}
                        {s.duration > 0 && (
                          <span className="alb-song__dur">{formatTime(s.duration)}</span>
                        )}
                        <div className="alb-song__play-icon">
                          {isCurrentlyPlaying && isPlaying ? (
                            <Pause size={14} fill="#fff" color="#fff" />
                          ) : (
                            <Play size={14} fill="#fff" color="#fff" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="alb-footer">
                  {albumTotalDuration > 0 && (
                    <span className="alb-footer__text">
                      {albumPageSongs.length} {albumPageSongs.length === 1 ? 'song' : 'songs'} · {formatTotalDuration(albumTotalDuration)}
                    </span>
                  )}
                  {albumPageData.primaryArtists.length > 0 && (
                    <div className="alb-footer__artists">
                      {albumPageData.primaryArtists.map((a) => {
                        const aImg = getImageUrl(a.image);
                        return (
                          <button
                            key={a.id}
                            className="alb-footer__artist-chip"
                            onClick={() => openArtistPage(a.id)}
                          >
                            {aImg ? (
                              <img src={aImg} alt={a.name} className="alb-footer__artist-img" />
                            ) : (
                              <div className="alb-footer__artist-placeholder">
                                <User size={12} />
                              </div>
                            )}
                            <span>{a.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ height: currentTrack ? 100 : 40 }} />
          </div>
        ) : null}

        {currentTrack && currentView === 'album' && (
          <div className="mini-bar" onClick={() => navigateTo('player')}>
            <div className="mini-bar__progress" style={{ width: `${progressPercentage}%` }} />
            <img src={currentTrack.coverUrl} alt="" className="mini-bar__cover" />
            <div className="mini-bar__info">
              <span className="mini-bar__title">{currentTrack.title}</span>
              <span className="mini-bar__artist">{currentTrack.artist}</span>
            </div>
            <button
              className="mini-bar__toggle"
              onClick={(e) => { e.stopPropagation(); togglePlay(); }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={18} fill="#fff" /> : <Play size={18} fill="#fff" style={{ marginLeft: 2 }} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}