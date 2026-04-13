from flask import Flask, render_template, redirect, url_for, request, flash
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
import datetime
import random
import json
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///agentic_pay.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'

# 数据模型
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(100), nullable=False)
    wallet_address = db.Column(db.String(100), nullable=True)

class PaymentReceipt(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    receipt_id = db.Column(db.String(100), unique=True, nullable=False)
    task_id = db.Column(db.String(50), nullable=False)
    agent_id = db.Column(db.String(50), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    recipient = db.Column(db.String(100), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    token = db.Column(db.String(100), nullable=False)
    method = db.Column(db.String(20), nullable=False)
    category = db.Column(db.String(50), nullable=False)
    session_id = db.Column(db.String(100), nullable=False)
    policy_hit = db.Column(db.Text, nullable=False)  # JSON string
    human_approval = db.Column(db.Boolean, nullable=False)
    risk_level = db.Column(db.String(20), nullable=False)  # low, medium, high
    status = db.Column(db.String(20), nullable=False)  # pending, approved, rejected, completed, failed
    reason = db.Column(db.Text, nullable=True)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)

class PaymentPolicy(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    agent_id = db.Column(db.String(50), unique=True, nullable=False)
    max_amount = db.Column(db.Float, nullable=False)
    daily_limit = db.Column(db.Float, nullable=False)
    weekly_limit = db.Column(db.Float, nullable=False)
    allowed_recipients = db.Column(db.Text, nullable=False)  # JSON string
    allowed_tokens = db.Column(db.Text, nullable=False)  # JSON string
    allowed_methods = db.Column(db.Text, nullable=False)  # JSON string
    require_human_approval = db.Column(db.Float, nullable=False)
    allowed_categories = db.Column(db.Text, nullable=False)  # JSON string
    blocked_categories = db.Column(db.Text, nullable=False)  # JSON string
    expires_at = db.Column(db.DateTime, nullable=False)

class Session(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.String(100), unique=True, nullable=False)
    agent_id = db.Column(db.String(50), nullable=False)
    address = db.Column(db.String(100), nullable=False)
    max_amount = db.Column(db.Float, nullable=False)
    daily_limit = db.Column(db.Float, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    allowed_recipients = db.Column(db.Text, nullable=False)  # JSON string
    allowed_methods = db.Column(db.Text, nullable=False)  # JSON string
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.datetime.utcnow)

# 创建数据库
with app.app_context():
    db.create_all()
    # 创建默认用户
    if not User.query.filter_by(username='admin').first():
        admin = User(username='admin', password='admin123')
        db.session.add(admin)
        db.session.commit()

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# 路由
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        user = User.query.filter_by(username=username, password=password).first()
        if user:
            login_user(user)
            return redirect(url_for('dashboard'))
        flash('Invalid username or password')
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

@app.route('/')
@login_required
def dashboard():
    # 计算统计数据
    receipts = PaymentReceipt.query.filter_by(user_id=current_user.id).all()
    total_spent = sum(r.amount for r in receipts if r.status == 'completed')
    daily_spent = sum(r.amount for r in receipts if r.status == 'completed' and 
                      r.timestamp.date() == datetime.date.today())
    pending_approvals = len([r for r in receipts if r.status == 'pending'])
    active_sessions = len([s for s in Session.query.all() if s.expires_at > datetime.datetime.utcnow()])
    
    # 模拟图表数据
    chart_data = [
        {'day': 'Mon', 'amount': 1.2},
        {'day': 'Tue', 'amount': 0.8},
        {'day': 'Wed', 'amount': 2.1},
        {'day': 'Thu', 'amount': 1.5},
        {'day': 'Fri', 'amount': 0.5},
        {'day': 'Sat', 'amount': 0.3},
        {'day': 'Sun', 'amount': 1.8},
    ]
    
    return render_template('dashboard.html', 
                         total_spent=total_spent, 
                         daily_spent=daily_spent, 
                         pending_approvals=pending_approvals, 
                         active_sessions=active_sessions,
                         chart_data=chart_data)

@app.route('/history')
@login_required
def history():
    receipts = PaymentReceipt.query.filter_by(user_id=current_user.id).order_by(PaymentReceipt.timestamp.desc()).all()
    return render_template('history.html', receipts=receipts)

@app.route('/policies', methods=['GET', 'POST'])
@login_required
def policies():
    if request.method == 'POST':
        agent_id = request.form['agent_id']
        max_amount = float(request.form['max_amount'])
        daily_limit = float(request.form['daily_limit'])
        weekly_limit = float(request.form['weekly_limit'])
        require_human_approval = float(request.form['require_human_approval'])
        allowed_categories = request.form['allowed_categories'].split(',')
        blocked_categories = request.form['blocked_categories'].split(',')
        
        # 检查是否已存在
        existing = PaymentPolicy.query.filter_by(agent_id=agent_id).first()
        if existing:
            existing.max_amount = max_amount
            existing.daily_limit = daily_limit
            existing.weekly_limit = weekly_limit
            existing.require_human_approval = require_human_approval
            existing.allowed_categories = json.dumps([c.strip() for c in allowed_categories])
            existing.blocked_categories = json.dumps([c.strip() for c in blocked_categories])
        else:
            policy = PaymentPolicy(
                agent_id=agent_id,
                max_amount=max_amount,
                daily_limit=daily_limit,
                weekly_limit=weekly_limit,
                allowed_recipients=json.dumps([]),
                allowed_tokens=json.dumps(['0x0000000000000000000000000000000000000000']),
                allowed_methods=json.dumps(['0x00000000']),
                require_human_approval=require_human_approval,
                allowed_categories=json.dumps([c.strip() for c in allowed_categories]),
                blocked_categories=json.dumps([c.strip() for c in blocked_categories]),
                expires_at=datetime.datetime.utcnow() + datetime.timedelta(days=7)
            )
            db.session.add(policy)
        db.session.commit()
        flash('Policy saved successfully')
    
    policies = PaymentPolicy.query.all()
    return render_template('policies.html', policies=policies)

@app.route('/sessions', methods=['GET', 'POST'])
@login_required
def sessions():
    if request.method == 'POST':
        agent_id = request.form['agent_id']
        max_amount = float(request.form['max_amount'])
        daily_limit = float(request.form['daily_limit'])
        
        # 生成随机地址
        address = '0x' + ''.join(random.choices('0123456789abcdef', k=40))
        session_id = f'session_{datetime.datetime.utcnow().timestamp()}'
        
        session = Session(
            session_id=session_id,
            agent_id=agent_id,
            address=address,
            max_amount=max_amount,
            daily_limit=daily_limit,
            expires_at=datetime.datetime.utcnow() + datetime.timedelta(days=1),
            allowed_recipients=json.dumps([]),
            allowed_methods=json.dumps(['0x00000000'])
        )
        db.session.add(session)
        db.session.commit()
        flash('Session created successfully')
    
    all_sessions = Session.query.all()
    return render_template('sessions.html', sessions=all_sessions, now=datetime.datetime.utcnow())

@app.route('/revoke_session/<session_id>')
@login_required
def revoke_session(session_id):
    session = Session.query.filter_by(session_id=session_id).first()
    if session:
        db.session.delete(session)
        db.session.commit()
        flash('Session revoked successfully')
    return redirect(url_for('sessions'))

@app.route('/settings', methods=['GET', 'POST'])
@login_required
def settings():
    if request.method == 'POST':
        if 'connect_wallet' in request.form:
            # 模拟连接钱包
            address = '0x' + ''.join(random.choices('0123456789abcdef', k=40))
            current_user.wallet_address = address
            db.session.commit()
            flash('Wallet connected successfully')
        elif 'disconnect_wallet' in request.form:
            current_user.wallet_address = None
            db.session.commit()
            flash('Wallet disconnected successfully')
    
    return render_template('settings.html')

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
