/**
 * virtualRoomRepository.js — Data Layer
 * All database queries and realtime pub/sub for Virtual Classroom & Community.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch student's enrolled group IDs */
export async function fetchStudentEnrolledGroupIds(studentId) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .select('group_id')
    .eq('student_id', studentId)
    .in('status', ['confirmed', 'active']);

  if (error) throw error;
  const ids = (data || []).map(e => e.group_id).filter(Boolean);
  return [...new Set(ids)];
}

/** Fetch teacher ID by email */
export async function fetchTeacherIdByEmailForRooms(email) {
  const { data, error } = await portalClient.database
    .from('academy_teachers')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (error) throw error;
  return data?.id || null;
}

/** Fetch group IDs assigned to a teacher */
export async function fetchTeacherAssignedGroupIds(teacherId) {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('id')
    .eq('teacher_id', teacherId);

  if (error) throw error;
  return (data || []).map(g => g.id);
}

/** Fetch all groups with course info for Room creation */
export async function fetchAllGroupsForVirtualRooms() {
  const { data, error } = await portalClient.database
    .from('course_groups')
    .select('id, group_name, course_id, teacher_id, location, courses(title_ar, title_en, title_fr, level, teaching_language, subject_id, course_subjects(name_ar, name_en, name_fr), course_categories(name_ar, name_en, name_fr, slug))')
    .order('group_name');

  if (error) throw error;
  return data || [];
}

/** Fetch rooms with role-based scoping */
export async function fetchVirtualRooms({ isTeacher, teacherGroupIds, isStudent, enrolledGroupIds } = {}) {
  let query = portalClient.database
    .from('virtual_rooms')
    .select('*, academy_teachers(id, full_name, specialization), course_groups(id, group_name, course_id, teacher_id, location, academy_teachers(id, full_name, specialization)), courses(title_ar, title_en, title_fr, level, teaching_language, category_id, subject_id, course_categories(name_ar, name_en, name_fr, slug), course_subjects(name_ar, name_en, name_fr)), course_subjects(name_ar, name_en, name_fr)')
    .order('created_at', { ascending: false });

  if (isTeacher) {
    if (teacherGroupIds && teacherGroupIds.length > 0) {
      query = query.in('group_id', teacherGroupIds);
    } else {
      return [];
    }
  } else if (isStudent) {
    if (enrolledGroupIds && enrolledGroupIds.length > 0) {
      query = query.in('group_id', enrolledGroupIds);
    } else {
      return [];
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/** Fetch posts for a room */
export async function fetchRoomPosts(roomId) {
  const { data, error } = await portalClient.database
    .from('virtual_room_posts')
    .select('*')
    .eq('room_id', roomId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch comments for a list of post IDs */
export async function fetchRoomComments(postIds) {
  if (!postIds || postIds.length === 0) return {};
  const { data, error } = await portalClient.database
    .from('virtual_room_comments')
    .select('*')
    .in('post_id', postIds)
    .order('created_at', { ascending: true });

  if (error) throw error;
  const mapped = {};
  (data || []).forEach(c => {
    if (!mapped[c.post_id]) mapped[c.post_id] = [];
    mapped[c.post_id].push(c);
  });
  return mapped;
}

/** Fetch resources for a room */
export async function fetchRoomResources(roomId) {
  const { data, error } = await portalClient.database
    .from('room_resources')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch roster students (strictly safe public fields: id, student_name, status, enrollment_date) */
export async function fetchRoomRoster(groupId) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .select('id, student_name, status, enrollment_date')
    .eq('group_id', groupId)
    .in('status', ['confirmed', 'active'])
    .order('student_name', { ascending: true });

  if (error) throw error;
  return data || [];
}

/** Create a post in a room */
export async function createRoomPost(payload) {
  const { data, error } = await portalClient.database
    .from('virtual_room_posts')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Add a comment to a post */
export async function createRoomComment(payload) {
  const { error } = await portalClient.database
    .from('virtual_room_comments')
    .insert([payload]);

  if (error) throw error;
}

/** Toggle pin status on a post */
export async function togglePinPost(postId, isPinned) {
  const { error } = await portalClient.database
    .from('virtual_room_posts')
    .update({ is_pinned: isPinned })
    .eq('id', postId);

  if (error) throw error;
}

/** Delete a post */
export async function deleteRoomPost(postId) {
  const { error } = await portalClient.database
    .from('virtual_room_posts')
    .delete()
    .eq('id', postId);

  if (error) throw error;
}

/** Upload/create a room resource record */
export async function createRoomResource(payload) {
  const { error } = await portalClient.database
    .from('room_resources')
    .insert([payload]);

  if (error) throw error;
}

/** Delete a room resource record */
export async function deleteRoomResource(id) {
  const { error } = await portalClient.database
    .from('room_resources')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

/** Create a new virtual room */
export async function createVirtualRoom(payload) {
  const { data, error } = await portalClient.database
    .from('virtual_rooms')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Update virtual room details */
export async function updateVirtualRoom(id, updates) {
  const { error } = await portalClient.database
    .from('virtual_rooms')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

/** Delete a virtual room */
export async function deleteVirtualRoom(id) {
  const { error } = await portalClient.database
    .from('virtual_rooms')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

/** Realtime room subscription helper */
export function subscribeRoomChannel(roomId, { onPostAdded, onCommentAdded } = {}) {
  try {
    const channel = portalClient.realtime.subscribe(`room:${roomId}`);
    if (onPostAdded) {
      portalClient.realtime.on('post_added', (payload) => {
        if (payload?.room_id === roomId) onPostAdded(payload);
      });
    }
    if (onCommentAdded) {
      portalClient.realtime.on('comment_added', (payload) => {
        if (payload?.room_id === roomId) onCommentAdded(payload);
      });
    }
    return channel;
  } catch (e) {
    console.warn('Realtime subscription error:', e);
    return null;
  }
}

/** Realtime broadcast event helper */
export function publishRoomEvent(roomId, eventName, payload) {
  try {
    portalClient.realtime.publish(`room:${roomId}`, eventName, payload);
  } catch (e) {
    // Safe to ignore in offline or unconfigured environments
  }
}

