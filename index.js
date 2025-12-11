// 환경변수 로드
require('dotenv').config();

// Express server
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Todo = require('./models/Todo');
const todosRouter = require('./routers/todos');

const PORT = process.env.PORT || 5001;

// MongoDB 연결 URI (환경변수에서 가져오기)
const MONGODB_URI = process.env.MONGO_URI 
  ? `${process.env.MONGO_URI}todoDB` 
  : 'mongodb://localhost:27017/todoDB';

// MongoDB 연결 함수 (Mongoose 사용)
async function connectToMongoDB() {
  try {
    console.log('MongoDB 연결 시도 중...');
    console.log(`연결 URI: ${MONGODB_URI}`);
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB 연결 성공');
    console.log(`📊 데이터베이스: ${mongoose.connection.db.databaseName} 사용`);
    
    // 연결 이벤트 리스너
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB 연결 오류:', err.message);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB 연결이 끊어졌습니다.');
    });
    
    return mongoose.connection;
  } catch (error) {
    console.error('❌ MongoDB 연결 오류:', error.message);
    throw error;
  }
}

/**
 * Todo 컬렉션 초기화 함수
 * Mongoose를 사용하므로 스키마에 정의된 인덱스가 자동으로 생성됩니다.
 */
async function initializeTodoCollection() {
  try {
    // Mongoose는 모델이 로드될 때 스키마에 정의된 인덱스를 자동으로 생성합니다
    // 인덱스 생성을 명시적으로 트리거하기 위해 모델 동기화
    await Todo.createIndexes();
    console.log('✅ Todo 컬렉션 인덱스 설정 완료');
    
    // 컬렉션 통계 확인
    const count = await Todo.countDocuments();
    console.log(`📋 현재 할일 개수: ${count}개`);
    
    return Todo;
  } catch (error) {
    console.error('❌ Todo 컬렉션 초기화 오류:', error.message);
    throw error;
  }
}

// Express 앱 생성
const app = express();

// CORS 미들웨어 설정 (모든 요청에 대해 CORS 허용)
app.use(cors({
  origin: '*', // 모든 출처 허용 (프로덕션에서는 특정 도메인 지정 권장)
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 미들웨어 설정
app.use(express.json()); // JSON 본문 파싱
app.use(express.urlencoded({ extended: true })); // URL 인코딩된 본문 파싱

// 라우터 설정
app.use('/todos', todosRouter);

// 루트 경로
app.get('/', (req, res) => {
  res.json({
    message: 'Todo Backend Server is running!',
    timestamp: new Date().toISOString(),
  });
});

// 404 핸들러
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '요청한 리소스를 찾을 수 없습니다.',
  });
});

// 에러 핸들러
app.use((err, req, res, next) => {
  console.error('서버 오류:', err);
  res.status(500).json({
    success: false,
    message: '서버 오류가 발생했습니다.',
    error: err.message,
  });
});

// MongoDB 연결 종료 함수
async function closeMongoDB() {
  try {
    await mongoose.connection.close();
    console.log('MongoDB 연결 종료');
  } catch (error) {
    console.error('MongoDB 연결 종료 오류:', error.message);
  }
}

// 서버 시작 및 MongoDB 연결
async function startServer() {
  try {
    // MongoDB 연결
    await connectToMongoDB();
    
    // Todo 컬렉션 초기화
    await initializeTodoCollection();
    
    // 서버 시작
    const server = app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
      console.log('Node.js is ready to use!');
      console.log(`📋 GET /todos - 할 일 목록 조회`);
      console.log(`📝 POST /todos - 할 일 생성`);
      console.log(`✏️  PATCH /todos/:id - 할 일 수정`);
      console.log(`🗑️  DELETE /todos/:id - 할 일 삭제`);
    });
    
    // 서버 에러 핸들링
    server.on('error', (error) => {
      console.error('서버 에러:', error.message);
      if (error.code === 'EADDRINUSE') {
        console.log(`포트 ${PORT}가 이미 사용 중입니다.`);
      }
    });
    
    // Graceful shutdown을 위한 server 변수 저장
    process.server = server;
    
  } catch (error) {
    console.error('서버 시작 실패:', error.message);
    await closeMongoDB();
    process.exit(1);
  }
}

// Graceful shutdown 처리
process.on('SIGINT', async () => {
  console.log('\n서버 종료 중...');
  await closeMongoDB();
  if (process.server) {
    process.server.close(() => {
      console.log('서버가 종료되었습니다.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

process.on('SIGTERM', async () => {
  console.log('\n서버 종료 중...');
  await closeMongoDB();
  if (process.server) {
    process.server.close(() => {
      console.log('서버가 종료되었습니다.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

startServer();
