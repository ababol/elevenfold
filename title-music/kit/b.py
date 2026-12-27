import sys,os,runpy; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); sys.dont_write_bytecode=True; runpy.run_path(f'{H}/{sys.argv[-1]}.py',run_name='__main__')
