const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Todo = require('../models/Todo');

/**
 * POST /todos
 * 할 일 생성
 * 
 * 요청 body:
 * {
 *   "title": "할 일 제목" (필수),
 *   "description": "할 일 설명" (선택),
 *   "completed": false (선택, 기본값: false)
 * }
 */
router.post('/', async (req, res) => {
  try {
    const { title, description, completed } = req.body;

    // 제목 검증
    if (!title || title.trim() === '') {
      return res.status(400).json({
        success: false,
        message: '할 일 제목은 필수입니다.',
      });
    }

    // 할 일 생성
    const todo = new Todo({
      title: title.trim(),
      description: description ? description.trim() : '',
      completed: completed || false,
    });

    await todo.save();

    res.status(201).json({
      success: true,
      message: '할 일이 생성되었습니다.',
      data: todo,
    });
  } catch (error) {
    console.error('할 일 생성 오류:', error);

    // Mongoose 검증 오류 처리
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: '입력값 검증 실패',
        errors: messages,
      });
    }

    res.status(500).json({
      success: false,
      message: '할 일 생성 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

/**
 * PATCH /todos/:id
 * 할 일 수정 (부분 업데이트)
 * 
 * 요청 body (모든 필드 선택):
 * {
 *   "title": "수정된 할 일 제목" (선택),
 *   "description": "수정된 할 일 설명" (선택),
 *   "completed": true (선택)
 * }
 */
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, completed } = req.body;

    // MongoDB ObjectId 형식 검증
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않은 할 일 ID입니다.',
      });
    }

    // 업데이트할 필드 객체 생성
    const updateFields = {};
    
    if (title !== undefined) {
      // 제목이 빈 문자열이면 에러
      if (title.trim() === '') {
        return res.status(400).json({
          success: false,
          message: '할 일 제목은 비어있을 수 없습니다.',
        });
      }
      updateFields.title = title.trim();
    }
    
    if (description !== undefined) {
      updateFields.description = description.trim();
    }
    
    if (completed !== undefined) {
      if (typeof completed !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'completed는 boolean 타입이어야 합니다.',
        });
      }
      updateFields.completed = completed;
    }

    // 업데이트할 필드가 없으면 에러
    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: '수정할 필드가 없습니다.',
      });
    }

    // 할 일 찾기 및 업데이트
    const todo = await Todo.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { 
        new: true, // 업데이트된 문서 반환
        runValidators: true // 스키마 검증 실행
      }
    );

    // 할 일이 존재하지 않으면 에러
    if (!todo) {
      return res.status(404).json({
        success: false,
        message: '할 일을 찾을 수 없습니다.',
      });
    }

    res.json({
      success: true,
      message: '할 일이 수정되었습니다.',
      data: todo,
    });
  } catch (error) {
    console.error('할 일 수정 오류:', error);

    // Mongoose 검증 오류 처리
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: '입력값 검증 실패',
        errors: messages,
      });
    }

    res.status(500).json({
      success: false,
      message: '할 일 수정 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

/**
 * DELETE /todos/:id
 * 할 일 삭제
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // MongoDB ObjectId 형식 검증
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않은 할 일 ID입니다.',
      });
    }

    // 할 일 찾기 및 삭제
    const todo = await Todo.findByIdAndDelete(id);

    // 할 일이 존재하지 않으면 에러
    if (!todo) {
      return res.status(404).json({
        success: false,
        message: '할 일을 찾을 수 없습니다.',
      });
    }

    res.json({
      success: true,
      message: '할 일이 삭제되었습니다.',
      data: todo,
    });
  } catch (error) {
    console.error('할 일 삭제 오류:', error);

    res.status(500).json({
      success: false,
      message: '할 일 삭제 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});
/**
 * GET /todos
 * 할 일 목록 조회
 */
router.get('/', async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      message: '할 일 목록을 불러왔습니다.',
      data: todos,
    });
  } catch (error) {
    console.error('할 일 목록 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '할 일 목록을 불러오는 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

module.exports = router;

