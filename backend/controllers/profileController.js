const Profile = require("../models/Profile");
const { isDbConnected, memoryStore } = require("../config/db");

const getProfile = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.profile || null
      });
    }

    const profile = await Profile.findOne().sort({ updatedAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      data: profile || null
    });
  } catch (err) {
    next(err);
  }
};

const upsertProfile = async (req, res, next) => {
  try {
    const {
      name,
      email,
      college,
      course,
      semester,
      dailyStudyGoalMinutes,
      bio
    } = req.body;

    if (!isDbConnected()) {
      const current = memoryStore.profile || { _id: "default-profile" };
      memoryStore.profile = {
        ...current,
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(college !== undefined && { college }),
        ...(course !== undefined && { course }),
        ...(semester !== undefined && { semester }),
        ...(dailyStudyGoalMinutes !== undefined && { dailyStudyGoalMinutes }),
        ...(bio !== undefined && { bio }),
        updatedAt: new Date().toISOString()
      };

      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.profile
      });
    }

    let profile = await Profile.findOne();
    if (!profile) {
      profile = await Profile.create({
        name,
        email,
        college,
        course,
        semester,
        dailyStudyGoalMinutes,
        bio
      });
      return res.status(201).json({
        success: true,
        source: "mongodb",
        data: profile
      });
    }

    if (name !== undefined) profile.name = name;
    if (email !== undefined) profile.email = email;
    if (college !== undefined) profile.college = college;
    if (course !== undefined) profile.course = course;
    if (semester !== undefined) profile.semester = semester;
    if (dailyStudyGoalMinutes !== undefined) {
      profile.dailyStudyGoalMinutes = dailyStudyGoalMinutes;
    }
    if (bio !== undefined) profile.bio = bio;

    await profile.save();

    res.status(200).json({
      success: true,
      source: "mongodb",
      data: profile
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProfile,
  upsertProfile
};